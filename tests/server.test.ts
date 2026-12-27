import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, expect, test } from 'vite-plus/test'
import { createApp } from '../server/app.ts'
import { createAuth } from '../server/auth.ts'
import { openDb, type Db } from '../server/db.ts'
import { grade } from '../src/lib/review.ts'

const open = (db: Db, dist?: string) =>
  createApp({
    db,
    auth: createAuth({
      db: db.raw,
      secret: 'only-for-these-tests-kJ3v9sQ0xT7bN2mW5y',
      url: 'http://localhost',
      production: false,
      sendCode: async () => {},
    }),
    passcode: 'pulla-123',
    dist,
  })
let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = open(openDb(':memory:'))
})
const json = (method: string, body: unknown, cookie = '') => ({
  method,
  body: JSON.stringify(body),
  headers: { 'content-type': 'application/json', cookie },
})
const login = async (passcode = 'pulla-123') => app.request('/api/login', json('POST', { passcode }))
const cookie = async () => (await login()).headers.get('set-cookie')!.split(';')[0]!

test('nothing is readable without logging in', async () => {
  expect((await app.request('/api/state')).status).toBe(401)
  expect((await app.request('/api/state', { headers: { cookie: 'session=made-up' } })).status).toBe(401)
})
test('wrong passcodes are refused, then slowed down', async () => {
  for (let i = 0; i < 5; i++) expect((await login('no')).status).toBe(401)
  expect((await login()).status).toBe(429)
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
test('signing out clears the session', async () => {
  const res = await app.request('/api/logout', json('POST', {}, await cookie()))
  expect(res.status).toBe(204)
  expect(res.headers.get('set-cookie')).toMatch(/^session=;.*Max-Age=0/)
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
