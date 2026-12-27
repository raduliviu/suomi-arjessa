import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, expect, test } from 'vite-plus/test'
import { createApp } from '../server/app.ts'
import { createAuth } from '../server/auth.ts'
import { openDb, type Db } from '../server/db.ts'
import { grade } from '../src/lib/review.ts'

let codes: Record<string, string>
const open = (db: Db, dist?: string) => {
  const auth = createAuth({
    db: db.raw,
    secret: 'only-for-these-tests-kJ3v9sQ0xT7bN2mW5y',
    url: 'http://localhost:8787',
    production: false,
    sendCode: async (to, code) => {
      codes[to] = code
    },
  })
  return createApp({ db, auth, ownerEmail: 'owner@example.com', dist })
}
let db: Db
let app: ReturnType<typeof createApp>
let cookies: Record<string, Promise<string>>
beforeEach(() => {
  codes = {}
  cookies = {}
  db = openDb(':memory:')
  app = open(db)
})
const json = (method: string, body: unknown, cookie = '') => ({
  method,
  body: JSON.stringify(body),
  headers: { 'content-type': 'application/json', origin: 'http://localhost:8787', cookie },
})
async function signIn(email: string) {
  await app.request('/api/auth/email-otp/send-verification-otp', json('POST', { email, type: 'sign-in' }))
  const res = await app.request('/api/auth/sign-in/email-otp', json('POST', { email, otp: codes[email.toLowerCase()] }))
  return res.headers.get('set-cookie')!.split(';')[0]!
}
/** Signs in once per test and person. */
const cookie = (email = 'owner@example.com') => (cookies[email] ??= signIn(email))
const state = async (email?: string) =>
  (await (await app.request('/api/state', { headers: { cookie: await cookie(email) } })).json()) as {
    user: { id: string; email: string; isOwner: boolean }
    cards: Record<string, unknown>
    steps: Record<string, unknown>
    flags: unknown[]
  }

test('nothing is readable without signing in', async () => {
  for (const cookie of ['', 'session=made-up', 'better-auth.session_token=made-up.x'])
    expect((await app.request('/api/state', { headers: { cookie } })).status).toBe(401)
})
test('the passcode no longer opens anything', async () => {
  expect((await app.request('/api/login', json('POST', { passcode: 'pulla-123' }))).status).toBe(401)
  expect((await app.request('/api/login', json('POST', {}, await cookie()))).status).toBe(404)
})
test("two people cannot see or change each other's progress", async () => {
  const [ann, ben] = [await cookie('ann@example.com'), await cookie('ben@example.com')]
  const step = { done: true, position: 0 }
  await app.request('/api/cards/kahvi', json('PUT', card(), ann))
  await app.request('/api/chapters/cafe/steps/listen', json('PUT', step, ann))
  expect(await state('ben@example.com')).toMatchObject({ cards: {}, steps: {} })
  await app.request('/api/cards/kahvi', json('PUT', { ...card(), reps: 9 }, ben))
  await app.request('/api/chapters/cafe/steps/listen', json('PUT', { done: false, position: 3 }, ben))
  expect(await state('ann@example.com')).toMatchObject({ cards: { kahvi: card() }, steps: { cafe: { listen: step } } })
})
test('an answer meant for someone else is refused', async () => {
  const ann = await state('ann@example.com')
  const send = async (id: string) => {
    const request = json('PUT', card(), await cookie('ben@example.com'))
    const headers = { ...request.headers, 'x-user-id': id }
    return (await app.request('/api/cards/kahvi', { ...request, headers })).status
  }
  expect(await send(ann.user.id)).toBe(401)
  expect((await state('ben@example.com')).cards).toEqual({})
  expect(await send((await state('ben@example.com')).user.id)).toBe(204)
})
test('using the app renews the sign-in', async () => {
  const c = await cookie()
  const ago = new Date(Date.now() - 10 * 864e5).toISOString()
  const until = new Date(Date.now() + 80 * 864e5).toISOString()
  db.raw.prepare('UPDATE session SET updatedAt = ?, expiresAt = ?').run(ago, until)
  const res = await app.request('/api/state', { headers: { cookie: c } })
  expect(res.headers.get('set-cookie')).toMatch(/session_token=.*Max-Age=7776000/)
})
test('the owner is known by email address, and takes over the old progress', async () => {
  db.raw.prepare("INSERT INTO old_cards VALUES ('shared', 'kahvi', ?)").run(JSON.stringify(card()))
  expect(await state('ann@example.com')).toMatchObject({
    user: { email: 'ann@example.com', isOwner: false },
    cards: {},
  })
  expect(await state('Owner@Example.com')).toMatchObject({
    user: { email: 'owner@example.com', isOwner: true },
    cards: { kahvi: card() },
  })
})
test('only the owner has the list of Finnish to check', async () => {
  const ann = await cookie('ann@example.com')
  const flag = { id: 'f1', text: 'x', note: '', page: '', createdAt: '2026-12-26T10:00:00.000Z' }
  expect((await app.request('/api/flags', json('POST', flag, ann))).status).toBe(404)
  expect((await app.request('/api/flags', json('POST', flag, await cookie()))).status).toBe(204)
  expect((await app.request('/api/flags/f1', json('DELETE', {}, ann))).status).toBe(404)
  expect([(await state('ann@example.com')).flags, (await state()).flags]).toEqual([[], [flag]])
})
const card = () => JSON.parse(JSON.stringify(grade(undefined, 'wrong', new Date('2026-12-27T10:00:00Z')))) as object
const put = async (path: string, body: unknown) => (await app.request(path, json('PUT', body, await cookie()))).status

test('progress comes back as saved', async () => {
  const c = await cookie()
  const flag = {
    id: 'f1',
    text: 'kaksi teetä',
    note: '',
    page: '/chapters/cafe/phrases',
    createdAt: '2026-12-26T10:00:00.000Z',
  }
  expect(await put('/api/cards/kahvi', card())).toBe(204)
  expect(await put('/api/chapters/cafe/steps/phrases', { done: false, position: 4 })).toBe(204)
  expect((await app.request('/api/flags', json('POST', flag, c))).status).toBe(204)
  const read = async () => (await app.request('/api/state', { headers: { cookie: c } })).json()
  expect(await read()).toEqual({
    user: { id: expect.any(String), email: 'owner@example.com', isOwner: true },
    cards: { kahvi: card() },
    steps: { cafe: { phrases: { done: false, position: 4, updatedAt: expect.any(String) } } },
    flags: [flag],
  })
  await app.request('/api/flags/f1', { method: 'DELETE', headers: { cookie: c, 'sec-fetch-site': 'same-origin' } })
  expect((await read()).flags).toEqual([])
})
test('unknown chapter, step or word is 400', async () => {
  const step = { done: true, position: 0 }
  expect(await put('/api/chapters/hello/steps/listen', step)).toBe(400)
  expect(await put('/api/chapters/cafe/steps/dance', step)).toBe(400)
  expect(await put('/api/cards/nope', card())).toBe(400)
  expect(await put('/api/cards/constructor', card())).toBe(400)
})
test('a card with a missing or wrong field is 400', async () => {
  const { due: _, ...noDue } = card() as { due: string }
  expect(await put('/api/cards/kahvi', noDue)).toBe(400)
  expect(await put('/api/cards/kahvi', { ...card(), reps: 'many' })).toBe(400)
  expect(await put('/api/cards/kahvi', { ...card(), due: 'soon' })).toBe(400)
})
test('a position below 0, above 1000 or not whole is 400', async () => {
  for (const position of [-1, 1001, 1.5, '4'])
    expect(await put('/api/chapters/cafe/steps/phrases', { done: false, position })).toBe(400)
  expect(await put('/api/chapters/cafe/steps/phrases', { done: 'yes', position: 0 })).toBe(400)
})
test('broken JSON is 400', async () => {
  const res = await app.request('/api/cards/kahvi', { ...json('PUT', {}, await cookie()), body: '{oops' })
  expect(res.status).toBe(400)
})
test("another site can't change anything", async () => {
  const c = await cookie()
  const form = { cookie: c, origin: 'https://evil.example', 'content-type': 'text/plain' }
  expect((await app.request('/api/flags', { method: 'POST', body: '{}', headers: form })).status).toBe(403)
})
test('any page address returns the app, but a missing file does not', async () => {
  const dist = mkdtempSync(join(tmpdir(), 'suomi-dist-'))
  writeFileSync(join(dist, 'index.html'), '<title>the app</title>')
  writeFileSync(join(dist, 'real.js'), 'yes')
  app = open(openDb(':memory:'), dist)
  for (const path of ['/', '/today', '/chapters/cafe/phrases'])
    expect(await (await app.request(path)).text(), path).toContain('the app')
  expect(await (await app.request('/real.js')).text()).toBe('yes')
  for (const path of ['/assets/missing.js', '/favicon.ico']) expect((await app.request(path)).status, path).toBe(404)
  expect((await app.request('/api/nope', { headers: { cookie: await cookie() } })).status).toBe(404)
  rmSync(dist, { recursive: true })
})
