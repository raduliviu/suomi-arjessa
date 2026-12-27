import { beforeEach, expect, test } from 'vite-plus/test'
import { createApp } from '../server/app.ts'
import { openDb } from '../server/db.ts'

let app: ReturnType<typeof createApp>
beforeEach(() => {
  app = createApp({ db: openDb(':memory:'), passcode: 'pulla-123' })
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
test('progress comes back as saved', async () => {
  const c = await cookie()
  expect((await app.request('/api/cards/kahvi', json('PUT', { due: '2026-12-27' }, c))).status).toBe(204)
  expect((await app.request('/api/steps/phrases', json('PUT', { done: false, position: 4 }, c))).status).toBe(204)
  const flag = { id: 'f1', text: 'kaksi teetä', note: '', createdAt: '2026-12-26' }
  expect((await app.request('/api/flags', json('POST', flag, c))).status).toBe(204)
  const read = async () => (await app.request('/api/state', { headers: { cookie: c } })).json()
  expect(await read()).toMatchObject({
    cards: { kahvi: { due: '2026-12-27' } },
    steps: { phrases: { done: false, position: 4 } },
    flags: [flag],
  })
  await app.request('/api/flags/f1', { method: 'DELETE', headers: { cookie: c } })
  expect((await read()).flags).toEqual([])
})
test('bad input is refused', async () => {
  const c = await cookie()
  expect((await app.request('/api/steps/dance', json('PUT', { done: true, position: 0 }, c))).status).toBe(400)
  expect((await app.request('/api/steps/listen', json('PUT', { done: 'yes' }, c))).status).toBe(400)
  expect(
    (
      await app.request('/api/cards/kahvi', {
        method: 'PUT',
        body: '{oops',
        headers: { cookie: c },
      })
    ).status,
  ).toBe(400)
})
