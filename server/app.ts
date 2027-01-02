import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { APIError } from 'better-auth/api'
import { getConnInfo } from '@hono/node-server/conninfo'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { csrf } from 'hono/csrf'
import { validator } from 'hono/validator'
import type { z, ZodType } from 'zod'
import { canReview, findChapter } from '../content/chapters.ts'
import { SAVED_STEP_IDS } from '../content/steps.ts'
import type { Auth } from './auth.ts'
import type { Db } from './db.ts'
import { limits } from './limits.ts'
import type { Progress } from './merge.ts'
import {
  cardSchema,
  codeSchema,
  deleteSchema,
  enterSchema,
  guestSchema,
  savedStepSchema,
  reportSchema,
  stepSchema,
} from './schemas.ts'

/** Answers 400 when the JSON sent doesn't fit the schema. The code tells the app what is wrong. */
const body = <T>(schema: ZodType<T>, code?: string) =>
  validator('json', (value, c) => {
    const result = schema.safeParse(value)
    return result.success ? result.data : c.json({ error: 'That did not look right.', code }, 400)
  })

/** Where a request comes from. Read from the connection, because anyone can write anything in a header. */
function clientAddress(c: Context): string {
  try {
    return getConnInfo(c).remote.address ?? '127.0.0.1'
  } catch {
    // No connection, as in tests.
    return '127.0.0.1'
  }
}
/** The request as Better Auth gets it. */
function forAuth(c: Context, body: unknown): Request {
  const headers = new Headers(c.req.raw.headers)
  headers.delete('content-length')
  headers.set('content-type', 'application/json')
  headers.set('x-client-ip', clientAddress(c))
  return new Request(c.req.url, { method: 'POST', headers, body: JSON.stringify(body) })
}
const codeRules = [
  { max: 1, within: 60 },
  { max: 5, within: 60 * 60 },
]

const reportRules = [{ max: 10, within: 60 * 60 }]

/** Keeps the words and steps that exist and make sense. */
function known({ cards, steps }: z.infer<typeof guestSchema>): Progress {
  const result: Progress = { cards: {}, steps: {} }
  for (const [wordId, value] of Object.entries(cards)) {
    const card = cardSchema.safeParse(value)
    if (card.success && canReview(wordId)) result.cards[wordId] = card.data
  }
  for (const [chapterId, value] of Object.entries(steps)) {
    if (!findChapter(chapterId) || typeof value !== 'object' || value === null) continue
    const chapter: Progress['steps'][string] = {}
    for (const stepId of SAVED_STEP_IDS) {
      const step = savedStepSchema.safeParse((value as Record<string, unknown>)[stepId])
      if (step.success) chapter[stepId] = step.data
    }
    result.steps[chapterId] = chapter
  }
  return result
}

/** Who is asking. Always taken from the session. */
interface Person {
  id: string
  email: string
  isOwner: boolean
}

export function createApp({
  db,
  auth,
  ownerEmail,
  dist,
  now = () => new Date(),
}: {
  db: Db
  auth: Auth
  /** Whose account opens the reports. */
  ownerEmail?: string
  /** The folder with the built app. Leave out to serve only the API. */
  dist?: string
  now?: () => Date
}) {
  const { take, giveBack } = limits(db.raw)
  /** The person whose session this is. Undefined for a guest. */
  const who = async (c: Context): Promise<Person | undefined> => {
    const { headers, response } = await auth.better.api.getSession({ headers: c.req.raw.headers, returnHeaders: true })
    if (!response) return undefined
    // A renewed sign-in comes with a new cookie.
    for (const cookie of headers.getSetCookie()) c.header('set-cookie', cookie, { append: true })
    const { id, email } = response.user
    return { id, email, isOwner: email === ownerEmail }
  }

  const app = new Hono<{ Variables: { user: Person } }>()
  const [small, large] = [bodyLimit({ maxSize: 16 * 1024 }), bodyLimit({ maxSize: 256 * 1024 })]
  // Only a guest's whole progress is ever large.
  app.use('/api/*', csrf(), (c, next) => (c.req.path === '/api/progress' ? large : small)(c, next))

  // The routes are chained so that the app knows every address and what it takes.
  const routes = app
    .post('/api/auth/email-otp/send-verification-otp', body(codeSchema, 'INVALID_EMAIL'), async (c) => {
      const asked = c.req.valid('json')
      const key = `code:${asked.email}`
      const wait = take(key, codeRules, now())
      if (wait > 0) return c.json({ code: wait > 60 ? 'CODE_TOO_MANY' : 'CODE_TOO_SOON', retryAfter: wait }, 429)
      const { response, failed } = await auth.requestCode(forAuth(c, asked))
      if (failed || !response.ok) giveBack(key)
      return failed ? c.json({ code: 'EMAIL_NOT_SENT' }, 502) : response
    })
    .post('/api/auth/sign-in/email-otp', body(enterSchema), async (c) => {
      const entered = c.req.valid('json')
      const response = await auth.better.handler(forAuth(c, entered))
      // That code is used up, so the next one doesn't have to wait.
      if (response.ok) giveBack(`code:${entered.email}`)
      return response
    })
    .post('/api/auth/sign-out', (c) => auth.better.handler(forAuth(c, {})))
    .post('/api/auth/revoke-sessions', (c) => auth.better.handler(forAuth(c, {})))
    // Better Auth can do more, such as passwords. None of it is meant to be reachable.
    .all('/api/auth/*', (c) => c.notFound())
    .post('/api/reports', body(reportSchema), (c) => {
      if (take(`report:${clientAddress(c)}`, reportRules, now()) > 0)
        return c.json({ error: 'That is a lot of reports. Try again later.' }, 429)
      db.addReport(c.req.valid('json'), now())
      return c.body(null, 204)
    })
    // For everyone else, these don't exist.
    .get('/api/reports', async (c) => ((await who(c))?.isOwner ? c.json(db.reports()) : c.json(null, 404)))
    .delete('/api/reports/:id', async (c) => {
      if (!(await who(c))?.isOwner) return c.json(null, 404)
      db.removeReport(c.req.param('id'))
      return c.body(null, 204)
    })
    .use('/api/*', async (c, next) => {
      const user = await who(c)
      // The app says whose answers it is sending. Someone else may have signed in since, in another tab.
      const meantFor = c.req.header('x-user-id')
      if (!user || (meantFor && meantFor !== user.id)) return c.json({ error: 'Sign in first.' }, 401)
      c.set('user', user)
      await next()
    })
    .get('/api/state', (c) => {
      const user = c.get('user')
      if (user.isOwner) db.adoptOld(user.id)
      return c.json({ user, ...db.state(user.id) })
    })
    .get('/api/account/export', (c) => {
      const { id, email } = c.get('user')
      const { cards, steps } = db.state(id)
      c.header('content-disposition', 'attachment; filename="suomi-arjessa.json"')
      return c.json({ email, exportedAt: now().toISOString(), words: cards, steps })
    })
    .post('/api/account/delete', body(deleteSchema), async (c) => {
      const { id, email } = c.get('user')
      try {
        // Signing in once more is how Better Auth checks a code, with its tries and time limit.
        // The session this makes goes with the account.
        await auth.better.api.signInEmailOTP({ body: { email, otp: c.req.valid('json').code } })
      } catch (e) {
        if (!(e instanceof APIError)) throw e
        return c.json({ code: String(e.body?.code) }, 400)
      }
      db.deleteUser(id)
      return c.body(null, 204)
    })
    .post('/api/progress', body(guestSchema), (c) => {
      db.combine(c.get('user').id, known(c.req.valid('json')))
      return c.body(null, 204)
    })
    .put('/api/cards/:wordId', body(cardSchema), (c) => {
      const wordId = c.req.param('wordId')
      if (!canReview(wordId)) return c.json({ error: 'No such word.' }, 400)
      db.saveCard(c.get('user').id, wordId, c.req.valid('json'))
      return c.body(null, 204)
    })
    .put('/api/chapters/:chapterId/steps/:stepId', body(stepSchema), (c) => {
      const { chapterId, stepId } = c.req.param()
      if (!findChapter(chapterId) || !SAVED_STEP_IDS.some((id) => id === stepId))
        return c.json({ error: 'No such step.' }, 400)
      db.saveStep(c.get('user').id, chapterId, stepId, c.req.valid('json'), new Date())
      return c.body(null, 204)
    })

  if (dist) {
    app.use('*', serveStatic({ root: dist }))
    // Pages such as /today only exist inside the app, so they all get index.html.
    app.get('*', async (c) => {
      if (c.req.path.startsWith('/api/') || extname(c.req.path)) return c.notFound()
      return c.html(await readFile(join(dist, 'index.html'), 'utf8'))
    })
  }
  return routes
}
export type Api = ReturnType<typeof createApp>
