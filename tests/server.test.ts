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
const report = { text: 'kaksi teetä', note: 'Too formal?', page: '/chapters/cafe/phrases' }
const send = (body: object, headers: Record<string, string> = {}) => {
  const request = json('POST', body)
  return app.request('/api/reports', { ...request, headers: { ...request.headers, ...headers } })
}
const reports = async () =>
  (await (await app.request('/api/reports', { headers: { cookie: await cookie() } })).json()) as { id: string }[]

test('a guest can report, and the row says nothing about who sent it', async () => {
  expect((await send(report)).status).toBe(204)
  expect((await send(report, { cookie: await cookie('ann@example.com') })).status).toBe(204)
  expect(await reports()).toEqual(
    Array(2).fill({ ...report, id: expect.any(String), createdAt: expect.stringMatching(/^\d{4}-.*Z$/) }),
  )
  const columns = db.raw.prepare("SELECT name FROM pragma_table_info('reports')").all()
  expect(columns.map((c) => c.name)).toEqual(['id', 'text', 'note', 'page', 'created_at'])
})
test('only the owner can read or remove reports', async () => {
  await send(report)
  const [{ id }] = (await reports()) as [{ id: string }]
  for (const c of ['', await cookie('ann@example.com')]) {
    expect((await app.request('/api/reports', { headers: { cookie: c } })).status).toBe(404)
    expect((await app.request(`/api/reports/${id}`, json('DELETE', {}, c))).status).toBe(404)
  }
  expect(await reports()).toHaveLength(1)
  expect((await app.request(`/api/reports/${id}`, json('DELETE', {}, await cookie()))).status).toBe(204)
  expect(await reports()).toEqual([])
})
test('ten reports an hour from one address', async () => {
  for (let k = 0; k < 10; k++) expect((await send(report)).status).toBe(204)
  expect((await send(report, { 'x-client-ip': '10.0.0.1' })).status).toBe(429)
  expect(await reports()).toHaveLength(10)
})
test('a report that is too long, or points outside the app, is 400', async () => {
  for (const wrong of [
    { text: 'x'.repeat(2001) },
    { note: 'x'.repeat(301) },
    { text: '' },
    { page: 'https://evil.example' },
    { page: '//evil.example' },
  ])
    expect((await send({ ...report, ...wrong })).status, JSON.stringify(wrong).slice(0, 40)).toBe(400)
})
const card = () => JSON.parse(JSON.stringify(grade(undefined, 'wrong', new Date('2026-12-27T10:00:00Z')))) as object
const put = async (path: string, body: unknown) => (await app.request(path, json('PUT', body, await cookie()))).status

test('progress comes back as saved', async () => {
  const c = await cookie()
  expect(await put('/api/cards/kahvi', card())).toBe(204)
  expect(await put('/api/chapters/cafe/steps/phrases', { done: false, position: 4 })).toBe(204)
  const read = async () => (await app.request('/api/state', { headers: { cookie: c } })).json()
  expect(await read()).toEqual({
    user: { id: expect.any(String), email: 'owner@example.com', isOwner: true },
    cards: { kahvi: card() },
    steps: { cafe: { phrases: { done: false, position: 4, updatedAt: expect.any(String) } } },
  })
})
test('unknown chapter, step or word is 400', async () => {
  const step = { done: true, position: 0 }
  expect(await put('/api/chapters/family/steps/listen', step)).toBe(400)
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
  expect((await app.request('/api/reports', { method: 'POST', body: '{}', headers: form })).status).toBe(403)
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

const bring = async (body: object, email = 'ann@example.com') =>
  (await app.request('/api/progress', json('POST', body, await cookie(email)))).status
const at = '2026-12-20T10:00:00.000Z'

test('guest progress joins an account that already has some, by the same rules', async () => {
  const c = await cookie('ann@example.com')
  await app.request('/api/cards/kahvi', json('PUT', { ...card(), reps: 5 }, c))
  await app.request('/api/chapters/cafe/steps/listen', json('PUT', { done: true, position: 0 }, c))
  await app.request('/api/chapters/cafe/steps/phrases', json('PUT', { done: false, position: 9 }, c))
  const guest = {
    cards: { kahvi: { ...card(), last_review: at, reps: 9 }, tee: card() },
    steps: {
      cafe: {
        listen: { done: false, position: 1, updatedAt: at },
        phrases: { done: false, position: 4, updatedAt: at },
        mission: { done: true, position: 0, updatedAt: at },
      },
    },
  }
  const joined = {
    cards: { kahvi: { ...card(), reps: 5 }, tee: card() },
    steps: { cafe: { listen: { done: true }, phrases: { position: 9 }, mission: { done: true } } },
  }
  for (let k = 0; k < 2; k++) {
    expect(await bring(guest)).toBe(204)
    expect(await state('ann@example.com')).toMatchObject(joined)
  }
  expect(await state('ben@example.com')).toMatchObject({ cards: {}, steps: {} })
})
test('unknown or damaged parts of guest progress are left out, and the rest is kept', async () => {
  const good = { done: true, position: 0, updatedAt: at }
  const sent = {
    cards: { kahvi: card(), tee: { ...card(), stability: 0 }, pulla: null, nope: card(), constructor: card() },
    steps: { cafe: { listen: good, ear: { done: 'yes' }, dance: good }, family: { listen: good }, home: 7 },
  }
  expect(await bring(sent)).toBe(204)
  const { cards, steps } = await state('ann@example.com')
  expect([cards, steps]).toEqual([{ kahvi: card() }, { cafe: { listen: good } }])
})
test('a step that is on hold keeps its progress', async () => {
  const ear = { done: true, position: 0, updatedAt: at }
  expect(await bring({ cards: {}, steps: { cafe: { ear } } })).toBe(204)
  expect((await state('ann@example.com')).steps).toEqual({ cafe: { ear } })
})
test('grammar rules are saved for review like words', async () => {
  expect(await put('/api/cards/rule-partitive', card())).toBe(204)
  expect((await state()).cards).toEqual({ 'rule-partitive': card() })
  expect(await put('/api/cards/rule-nope', card())).toBe(400)
})
test('guest progress needs a signed-in person and the right shape', async () => {
  expect((await app.request('/api/progress', json('POST', { cards: {}, steps: {} }))).status).toBe(401)
  expect(await bring({ cards: 3, steps: {} })).toBe(400)
})
test('a lot of guest progress fits, but not without end', async () => {
  const many = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, k) => [`word-${k}`, card()]))
  expect(await bring({ cards: { ...many(600), kahvi: card() }, steps: {} })).toBe(204)
  expect((await state('ann@example.com')).cards).toEqual({ kahvi: card() })
  expect(await bring({ cards: many(3000), steps: {} })).toBe(413)
  expect(await put('/api/cards/kahvi', { ...card(), more: 'x'.repeat(17_000) })).toBe(413)
})

const askCode = async (email: string) => {
  db.raw.exec('DELETE FROM uses')
  await app.request('/api/auth/email-otp/send-verification-otp', json('POST', { email, type: 'sign-in' }))
  return codes[email]!
}
const remove = async (code: unknown, email = 'ann@example.com') =>
  app.request('/api/account/delete', json('POST', { code }, await cookie(email)))

test('the download holds your own data and nothing of anyone else', async () => {
  for (const [email, word] of [
    ['ann@example.com', 'kahvi'],
    ['ben@example.com', 'tee'],
  ] as const) {
    const c = await cookie(email)
    await app.request(`/api/cards/${word}`, json('PUT', card(), c))
    await app.request('/api/chapters/cafe/steps/listen', json('PUT', { done: true, position: 0 }, c))
  }
  const res = await app.request('/api/account/export', { headers: { cookie: await cookie('ann@example.com') } })
  expect(res.headers.get('content-disposition')).toBe('attachment; filename="suomi-arjessa.json"')
  expect(await res.json()).toEqual({
    email: 'ann@example.com',
    exportedAt: expect.any(String),
    words: { kahvi: card() },
    steps: { cafe: { listen: { done: true, position: 0, updatedAt: expect.any(String) } } },
  })
  expect((await app.request('/api/account/export')).status).toBe(401)
})
test('deleting needs a fresh code for your own address', async () => {
  await cookie('ann@example.com')
  expect((await remove(undefined)).status).toBe(400)
  const others = await askCode('ben@example.com')
  const own = await askCode('ann@example.com')
  for (const wrong of [own === '000000' ? '111111' : '000000', ...(others === own ? [] : [others])]) {
    const res = await remove(wrong)
    expect([res.status, await res.json()]).toEqual([400, { code: 'INVALID_OTP' }])
  }
  expect((await state('ann@example.com')).user.email).toBe('ann@example.com')
  expect((await remove(own)).status).toBe(204)
})
test('nothing is left after deleting, and others keep everything', async () => {
  const { user } = await state('ann@example.com')
  for (const email of ['ann@example.com', 'ben@example.com'])
    await app.request('/api/cards/kahvi', json('PUT', card(), await cookie(email)))
  expect((await remove(await askCode('ann@example.com'))).status).toBe(204)
  const tables = db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()
  const left = tables.map((t) => JSON.stringify(db.raw.prepare(`SELECT * FROM "${String(t.name)}"`).all())).join()
  expect(left).not.toContain(user.id)
  expect(left).not.toContain('ann@example.com')
  const res = await app.request('/api/state', { headers: { cookie: await cookie('ann@example.com') } })
  expect(res.status).toBe(401)
  expect((await state('ben@example.com')).cards).toEqual({ kahvi: card() })
})
test("signing out everywhere ends the other device's session", async () => {
  const phone = await signIn('ann@example.com')
  db.raw.exec('DELETE FROM uses')
  const laptop = await signIn('ann@example.com')
  expect((await app.request('/api/auth/revoke-sessions', json('POST', {}, laptop))).status).toBe(200)
  for (const c of [phone, laptop])
    expect((await app.request('/api/state', { headers: { cookie: c } })).status).toBe(401)
})
