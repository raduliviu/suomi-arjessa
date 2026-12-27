import { createHmac, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { csrf } from 'hono/csrf'
import { validator } from 'hono/validator'
import type { ZodType } from 'zod'
import { findChapter, findWord } from '../content/chapters.ts'
import { STEP_IDS } from '../content/steps.ts'
import { SHARED, type Db } from './db.ts'
import { cardSchema, flagSchema, loginSchema, stepSchema, type CardJson } from './schemas.ts'

/** Answers 400 when the JSON sent doesn't fit the schema. */
const body = <T>(schema: ZodType<T>) =>
  validator('json', (value, c) => {
    const result = schema.safeParse(value)
    return result.success ? result.data : c.json({ error: 'That did not look right.' }, 400)
  })

export function createApp({
  db,
  passcode,
  secure = false,
  dist,
}: {
  db: Db
  passcode: string
  secure?: boolean
  /** The folder with the built app. Leave out to serve only the API. */
  dist?: string
}) {
  // The session changes with the passcode, so changing it logs every device out.
  const sign = (s: string) => createHmac('sha256', passcode).update(s).digest()
  const session = sign('session').toString('hex')
  const same = (a: string, b: string) => timingSafeEqual(sign(a), sign(b))
  let failures: number[] = []

  const app = new Hono()
  app.use('/api/*', csrf(), bodyLimit({ maxSize: 16 * 1024 }))

  // The routes are chained so that the app knows every address and what it takes.
  const routes = app
    .post('/api/login', body(loginSchema), (c) => {
      const now = Date.now()
      failures = failures.filter((t) => now - t < 60_000)
      if (failures.length >= 5) return c.json({ error: 'Too many tries. Wait a minute.' }, 429)
      if (!same(c.req.valid('json').passcode, passcode)) {
        failures.push(now)
        return c.json({ error: 'That passcode is not right.' }, 401)
      }
      const maxAge = 60 * 60 * 24 * 365
      setCookie(c, 'session', session, { httpOnly: true, sameSite: 'Lax', secure, path: '/', maxAge })
      return c.body(null, 204)
    })
    .post('/api/logout', (c) => {
      deleteCookie(c, 'session', { path: '/', secure })
      return c.body(null, 204)
    })
    .use('/api/*', async (c, next) => {
      if (!same(getCookie(c, 'session') ?? '', session)) return c.json({ error: 'Log in first.' }, 401)
      await next()
    })
    .get('/api/state', (c) => {
      const { cards, steps, flags } = db.state(SHARED)
      return c.json({ cards: cards as Record<string, CardJson>, steps, flags })
    })
    .put('/api/cards/:wordId', body(cardSchema), (c) => {
      const wordId = c.req.param('wordId')
      if (!findWord(wordId)) return c.json({ error: 'No such word.' }, 400)
      db.saveCard(SHARED, wordId, c.req.valid('json'))
      return c.body(null, 204)
    })
    .put('/api/chapters/:chapterId/steps/:stepId', body(stepSchema), (c) => {
      const { chapterId, stepId } = c.req.param()
      if (!findChapter(chapterId) || !STEP_IDS.some((id) => id === stepId))
        return c.json({ error: 'No such step.' }, 400)
      db.saveStep(SHARED, chapterId, stepId, c.req.valid('json'), new Date())
      return c.body(null, 204)
    })
    .post('/api/flags', body(flagSchema), (c) => {
      db.addFlag(SHARED, c.req.valid('json'))
      return c.body(null, 204)
    })
    .delete('/api/flags/:id', (c) => {
      db.removeFlag(SHARED, c.req.param('id'))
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
