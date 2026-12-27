import { createHmac, timingSafeEqual } from 'node:crypto'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { getCookie, setCookie } from 'hono/cookie'
import { SHARED, type Db, type Flag } from './db.ts'

const STEPS = ['listen', 'phrases', 'pattern', 'ear', 'roleplay', 'quick', 'mission']
const ID = /^[\w-]{1,64}$/
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function createApp({ db, passcode, secure = false }: { db: Db; passcode: string; secure?: boolean }) {
  // The session changes with the passcode, so changing it logs every device out.
  const sign = (s: string) => createHmac('sha256', passcode).update(s).digest()
  const session = sign('session').toString('hex')
  const same = (a: string, b: string) => timingSafeEqual(sign(a), sign(b))
  let failures: number[] = []

  const app = new Hono()
  app.use('/api/*', bodyLimit({ maxSize: 16 * 1024 }))
  const body = async (c: { req: { json(): Promise<unknown> } }) => c.req.json().catch(() => undefined)

  app.post('/api/login', async (c) => {
    const now = Date.now()
    failures = failures.filter((t) => now - t < 60_000)
    if (failures.length >= 5) return c.json({ error: 'Too many tries. Wait a minute.' }, 429)
    const given = await body(c)
    if (!isObject(given) || typeof given.passcode !== 'string' || !same(given.passcode, passcode)) {
      failures.push(now)
      return c.json({ error: 'That passcode is not right.' }, 401)
    }
    setCookie(c, 'session', session, { httpOnly: true, sameSite: 'Lax', secure, path: '/', maxAge: 60 * 60 * 24 * 365 })
    return c.body(null, 204)
  })
  app.use('/api/*', async (c, next) => {
    if (!same(getCookie(c, 'session') ?? '', session)) return c.json({ error: 'Log in first.' }, 401)
    await next()
  })

  app.get('/api/state', (c) => {
    const { cards, steps, flags } = db.state(SHARED)
    return c.json({ cards, steps: steps.cafe ?? {}, flags })
  })
  app.put('/api/cards/:id', async (c) => {
    const id = c.req.param('id'),
      card = await body(c)
    if (!ID.test(id) || !isObject(card)) return c.json({ error: 'Bad card' }, 400)
    db.saveCard(SHARED, id, card)
    return c.body(null, 204)
  })
  app.put('/api/steps/:id', async (c) => {
    const id = c.req.param('id'),
      step = await body(c)
    if (!STEPS.includes(id) || !isObject(step) || typeof step.done !== 'boolean' || !Number.isInteger(step.position))
      return c.json({ error: 'Bad step' }, 400)
    db.saveStep(SHARED, 'cafe', id, { done: step.done, position: step.position as number }, new Date())
    return c.body(null, 204)
  })
  app.post('/api/flags', async (c) => {
    const f = await body(c)
    if (
      !isObject(f) ||
      ![f.id, f.text, f.note, f.createdAt].every((x) => typeof x === 'string') ||
      !ID.test(f.id as string)
    )
      return c.json({ error: 'Bad flag' }, 400)
    db.addFlag(SHARED, { id: f.id, text: f.text, note: f.note, createdAt: f.createdAt } as Flag)
    return c.body(null, 204)
  })
  app.delete('/api/flags/:id', (c) => {
    db.removeFlag(SHARED, c.req.param('id'))
    return c.body(null, 204)
  })
  return app
}
