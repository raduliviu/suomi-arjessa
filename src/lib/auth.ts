import { createAuthClient } from 'better-auth/client'
import { emailOTPClient } from 'better-auth/client/plugins'
import { hc } from 'hono/client'
import type { Api } from '../../server/app.ts'

const { api } = hc<Api>('/')

/** Something that went wrong, in words for the person reading it. */
export interface Problem {
  text: string
  /** Seconds until a new code can be asked for. The one sent before still works. */
  wait?: number
}

const make = () => createAuthClient({ plugins: [emailOTPClient()] })
let made: ReturnType<typeof make> | undefined
/** Made when first needed, because the single-file preview has no server to talk to. */
const client = () => (made ??= make())

interface Failure {
  status: number
  code?: string
  /** Seconds. */
  retryAfter?: number
}
const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`

function inWords({ status, code, retryAfter = 0 }: Failure): string {
  switch (code) {
    case 'INVALID_OTP':
      return "That code isn't right. Check the newest email, or ask for a new code."
    case 'OTP_EXPIRED':
      return 'That code has expired. Ask for a new one.'
    case 'TOO_MANY_ATTEMPTS':
      return 'Too many tries with that code. Ask for a new one.'
    case 'CODE_TOO_SOON':
      return `You can ask for a new code in ${count(retryAfter, 'second')}.`
    case 'CODE_TOO_MANY':
      return `That's a lot of codes. Try again in ${count(Math.ceil(retryAfter / 60), 'minute')}.`
    case 'INVALID_EMAIL':
      return "That address can't be used here. Check it for typos, or use another one."
    case 'EMAIL_NOT_SENT':
      return "The email couldn't be sent. Try again."
  }
  if (status === 429) return "That's a lot of tries. Wait a minute, then try again."
  return 'Something went wrong. Try again.'
}

/** Resolves to a problem, or undefined when it worked. */
async function attempt(request: () => Promise<{ error: Failure | null }>): Promise<Problem | undefined> {
  try {
    const { error } = await request()
    return error
      ? { text: inWords(error), wait: error.code === 'CODE_TOO_SOON' ? error.retryAfter : undefined }
      : undefined
  } catch {
    return { text: "Can't reach the server. Check your connection." }
  }
}

export async function sendCode(email: string): Promise<Problem | undefined> {
  // Only a rough check. The server decides.
  if (!/^\S+@\S+\.\S+$/.test(email)) return { text: "That doesn't look like an email address." }
  return attempt(() => client().emailOtp.sendVerificationOtp({ email, type: 'sign-in' }))
}
export const enterCode = (email: string, otp: string) => attempt(() => client().signIn.emailOtp({ email, otp }))

export async function endSession(): Promise<void> {
  if (await attempt(() => client().signOut())) throw new Error('Could not sign out')
}
/** False when nobody was signed in here any more, so nothing could be ended. */
export async function endEverySession(): Promise<boolean> {
  const { error } = await client().revokeSessions()
  if (error?.status === 401) return false
  if (error) throw new Error('Could not sign out')
  return true
}
/** Deletes the account of whoever is signed in. Needs a fresh code. */
export const removeAccount = (code: string) =>
  attempt(async () => {
    const res = await api.account.delete.$post({ json: { code } })
    if (res.ok) return { error: null }
    const told = (await res.json().catch(() => ({}))) as { code?: string }
    return { error: { status: Number(res.status), code: told.code } }
  })
