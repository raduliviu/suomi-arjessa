import { AsyncLocalStorage } from 'node:async_hooks'
import type { DatabaseSync } from 'node:sqlite'
import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins'
import type { SendCode } from './mail.ts'

const DAY = 60 * 60 * 24
const SEND_TIMEOUT = 10_000

const inTime = <T>(work: Promise<T>): Promise<T> => {
  let timer: NodeJS.Timeout
  const late = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new Error('Sending took too long')), SEND_TIMEOUT)
  })
  return Promise.race([work, late]).finally(() => clearTimeout(timer))
}

export function createAuth({
  db,
  secret,
  url,
  production,
  sendCode,
}: {
  db: DatabaseSync
  secret: string
  url: string
  production: boolean
  sendCode: SendCode
}) {
  // Better Auth answers "success" even when sending fails, so each request keeps its own note of it.
  const outcome = new AsyncLocalStorage<{ failed: boolean }>()
  const better = betterAuth({
    database: db,
    baseURL: url,
    secret,
    telemetry: { enabled: false },
    logger: { level: 'error' },
    // The dev server has another port than this one.
    trustedOrigins: production ? [] : ['http://localhost:*'],
    session: { expiresIn: 90 * DAY, updateAge: DAY },
    rateLimit: { enabled: true, storage: 'database' },
    advanced: {
      // app.ts fills this header in from the connection.
      ipAddress: { ipAddressHeaders: ['x-client-ip'] },
      // Better Auth skips this check in tests unless told not to.
      disableOriginCheck: false,
    },
    databaseHooks: {
      // Nothing here needs to know where or with what someone signed in.
      session: { create: { before: async (s) => ({ data: { ...s, ipAddress: null, userAgent: null } }) } },
    },
    plugins: [
      // Six digits, 5 minutes and 3 tries are its defaults, written out because the pages mention them.
      emailOTP({
        otpLength: 6,
        expiresIn: 5 * 60,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        rateLimit: { window: 60, max: 10 },
        async sendVerificationOTP({ email, otp }) {
          try {
            await inTime(sendCode(email, otp))
          } catch (e) {
            const note = outcome.getStore()
            if (note) note.failed = true
            console.error('A sign-in code could not be sent:', e instanceof Error ? e.message : 'unknown reason')
          }
        },
      }),
    ],
  })
  return {
    better,
    /** Passes on a request for a code. `failed` when the email could not be sent. */
    async requestCode(request: Request) {
      const note = { failed: false }
      const response = await outcome.run(note, () => better.handler(request))
      return { response, failed: note.failed }
    },
  }
}
export type Auth = ReturnType<typeof createAuth>
