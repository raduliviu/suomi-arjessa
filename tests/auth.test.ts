import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getMigrations } from 'better-auth/db/migration'
import { beforeEach, expect, test, vi } from 'vite-plus/test'
import { createApp } from '../server/app.ts'
import { createAuth } from '../server/auth.ts'
import { openDb, type Db } from '../server/db.ts'
import { settings } from '../server/settings.ts'

const secret = 'only-for-these-tests-kJ3v9sQ0xT7bN2mW5y'
let sent: { to: string; code: string }[]
let sending: () => Promise<void>
let now: Date
let db: Db
let app: ReturnType<typeof createApp>
const open = (path = ':memory:') => {
  db = openDb(path)
  const auth = createAuth({
    db: db.raw,
    secret,
    url: 'http://localhost:8787',
    production: false,
    sendCode: async (to, code) => {
      await sending()
      sent.push({ to, code })
    },
  })
  app = createApp({ db, auth, now: () => now })
  return auth
}
beforeEach(() => {
  sent = []
  sending = async () => {}
  now = new Date()
  open()
})
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(`/api/auth/${path}`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', origin: 'http://localhost:8787', ...headers },
  })
const ask = (email: string, headers?: Record<string, string>) =>
  post('email-otp/send-verification-otp', { email, type: 'sign-in' }, headers)
const enter = (email: string, otp: string) => post('sign-in/email-otp', { email, otp })
const code = () => sent.at(-1)!.code
const wrong = () => (code() === '000000' ? '111111' : '000000')
const later = (seconds: number) => (now = new Date(+now + seconds * 1000))
const rows = (table: string) => db.raw.prepare(`SELECT * FROM "${table}"`).all()

test('the right code signs in, and creates one account however the address is typed', async () => {
  for (const email of [' Learner@Example.com ', 'learner@example.com']) {
    expect((await ask(email)).status).toBe(200)
    expect(sent.at(-1)!.to).toBe('learner@example.com')
    const res = await enter(email, code())
    expect(res.status).toBe(200)
    expect(res.headers.get('set-cookie')).toMatch(/Max-Age=7776000.*HttpOnly.*SameSite=Lax/)
    later(61)
  }
  expect(rows('user')).toHaveLength(1)
})
test('a wrong code is refused, and a third wrong one uses the code up', async () => {
  await ask('a@example.com')
  for (let k = 0; k < 3; k++) {
    const res = await enter('a@example.com', wrong())
    expect([res.status, await res.json()]).toMatchObject([400, { code: 'INVALID_OTP' }])
  }
  expect((await enter('a@example.com', code())).status).toBe(403)
  expect(rows('session')).toEqual([])
})
test('an old code stops working when a new one is sent', async () => {
  await ask('a@example.com')
  const old = code()
  later(61)
  await ask('a@example.com')
  if (old !== code()) expect((await enter('a@example.com', old)).status).toBe(400)
  expect((await enter('a@example.com', code())).status).toBe(200)
})
test('an expired code says so', async () => {
  await ask('a@example.com')
  const { expiresAt } = rows('verification')[0]!
  expect(+new Date(expiresAt as string) - Date.now()).toBeLessThanOrEqual(5 * 60_000)
  db.raw.exec(`UPDATE verification SET expiresAt = '2020-01-01T00:00:00.000Z'`)
  expect(await (await enter('a@example.com', code())).json()).toMatchObject({ code: 'OTP_EXPIRED' })
})
test('codes are not stored as typed', async () => {
  await ask('a@example.com')
  expect(code()).toMatch(/^\d{6}$/)
  expect(JSON.stringify(rows('verification').map((r) => r.value))).not.toContain(code())
})
test('a new code needs 60 seconds, and an hour allows five, also after a restart', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'suomi-auth-'))
  try {
    open(join(folder, 'a.db'))
    expect((await ask('a@example.com')).status).toBe(200)
    later(20)
    db.close()
    open(join(folder, 'a.db'))
    const soon = await ask('A@example.com')
    expect([soon.status, await soon.json()]).toEqual([429, { code: 'CODE_TOO_SOON', retryAfter: 40 }])
    expect((await ask('b@example.com')).status).toBe(200)
    for (let k = 0; k < 4; k++) {
      later(61)
      expect((await ask('a@example.com')).status).toBe(200)
    }
    later(61)
    const many = await ask('a@example.com')
    expect([many.status, await many.json()]).toEqual([429, { code: 'CODE_TOO_MANY', retryAfter: 3600 - 20 - 5 * 61 }])
    later(3600)
    // Our own clock moves in this test, Better Auth's doesn't, so its count per address is cleared by hand.
    db.raw.exec('DELETE FROM rateLimit')
    expect((await ask('a@example.com')).status).toBe(200)
    db.close()
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
test('after signing in, the next code does not have to wait, but a wrong code changes nothing', async () => {
  await ask('a@example.com')
  await enter('a@example.com', code() === '000000' ? '111111' : '000000')
  expect((await ask('a@example.com')).status).toBe(429)
  expect((await enter('a@example.com', code())).status).toBe(200)
  expect((await ask('a@example.com')).status).toBe(200)
})
test('a code that could not be sent is reported and does not count', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  sending = async () => {
    throw new Error('down')
  }
  const res = await ask('a@example.com')
  expect([res.status, await res.json()]).toEqual([502, { code: 'EMAIL_NOT_SENT' }])
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/a@example|\b\d{6}\b/)
  log.mockRestore()
  sending = async () => {}
  expect((await ask('a@example.com')).status).toBe(200)
})
test('an address that cannot be used is named as the problem', async () => {
  const res = await ask('jörg@example.com')
  expect(res.status).toBe(400)
  expect(await res.json()).toMatchObject({ code: 'INVALID_EMAIL' })
  expect(sent).toEqual([])
})
test('asking looks the same whether or not the account exists', async () => {
  await ask('a@example.com')
  await enter('a@example.com', code())
  later(61)
  const [known, unknown] = [await ask('a@example.com'), await ask('new@example.com')]
  expect([known.status, await known.text()]).toEqual([unknown.status, await unknown.text()])
})
test('a session holds no network address or browser name', async () => {
  await ask('a@example.com')
  await post('sign-in/email-otp', { email: 'a@example.com', otp: code() }, { 'user-agent': 'Browser 1' })
  expect(rows('session')[0]).toMatchObject({ ipAddress: null, userAgent: null })
})
test('a made-up address header does not escape the limits', async () => {
  const statuses: number[] = []
  for (let k = 0; k < 11; k++) {
    const fake = `10.0.0.${k}`
    statuses.push((await ask(`p${k}@example.com`, { 'x-client-ip': fake, 'x-forwarded-for': fake })).status)
  }
  expect(statuses).toEqual([...Array<number>(10).fill(200), 429])
})
test('only the four routes the app uses exist', async () => {
  for (const path of [
    'update-user',
    'delete-user',
    'sign-up/email',
    'sign-in/email',
    'email-otp/request-password-reset',
    'email-otp/check-verification-otp',
  ])
    expect((await post(path, {})).status, path).toBe(404)
  expect((await app.request('/api/auth/list-sessions')).status).toBe(404)
  const other = await post('email-otp/send-verification-otp', { email: 'a@example.com', type: 'forget-password' })
  expect(other.status).toBe(400)
  expect((await ask('not an address')).status).toBe(400)
})
test('another site cannot ask for a code', async () => {
  expect((await ask('a@example.com', { origin: 'https://evil.example' })).status).toBe(403)
  expect(sent).toEqual([])
})
test('signing out ends the session', async () => {
  await ask('a@example.com')
  const cookie = (await enter('a@example.com', code())).headers.get('set-cookie')!.split(';')[0]!
  expect((await post('sign-out', {}, { cookie })).status).toBe(200)
  expect(rows('session')).toEqual([])
})
test('the migration has every table Better Auth wants', async () => {
  const { toBeCreated, toBeAdded } = await getMigrations(open().better.options)
  expect([toBeCreated, toBeAdded]).toEqual([[], []])
})
test('tidying removes only what has ended', async () => {
  await ask('a@example.com')
  await enter('a@example.com', code())
  await ask('b@example.com')
  db.tidy(new Date())
  expect(['session', 'verification', 'rateLimit'].map((t) => rows(t).length)).toEqual([1, 1, 2])
  // Only b's code: the other was used, so it no longer counts.
  expect(rows('uses')).toHaveLength(1)
  db.tidy(new Date(Date.now() + 91 * 864e5))
  for (const t of ['session', 'verification', 'rateLimit', 'uses']) expect(rows(t), t).toEqual([])
  expect(rows('user')).toHaveLength(1)
})

test('in production, missing settings stop the start and are named', () => {
  const good = { NODE_ENV: 'production', BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: 'https://example.com' }
  expect(() => settings({ ...good, BETTER_AUTH_SECRET: undefined })).toThrow('BETTER_AUTH_SECRET')
  expect(() => settings({ ...good, BETTER_AUTH_SECRET: 'short' })).toThrow('BETTER_AUTH_SECRET')
  expect(() => settings({ ...good, BETTER_AUTH_URL: undefined })).toThrow('BETTER_AUTH_URL')
  expect(() => settings({ ...good, BETTER_AUTH_URL: 'http://example.com' })).toThrow('BETTER_AUTH_URL')
  expect(() => settings(good)).toThrow('No email service is set up yet')
})
test('git ignores a database and its secret wherever they are in the project', () => {
  const names = ['secret', 'my.db', 'my.db-wal', 'my.db-shm', 'my.db-journal', 'my.db.before-003']
  const files = names.flatMap((name) => [name, `elsewhere/${name}`])
  const { stdout } = spawnSync('git', ['check-ignore', '--no-index', ...files], { encoding: 'utf8' })
  expect(stdout.trim().split('\n')).toEqual(files)
})
test('on your own computer, one secret is made and kept', () => {
  const folder = mkdtempSync(join(tmpdir(), 'suomi-set-'))
  try {
    const env = { DB_PATH: join(folder, 'data', 'progress.db'), OWNER_EMAIL: ' Me@Example.com ' }
    const first = settings(env)
    expect(first).toMatchObject({ production: false, port: 8787, ownerEmail: 'me@example.com' })
    expect(first.secret.length).toBeGreaterThanOrEqual(32)
    expect(settings(env).secret).toBe(first.secret)
    const file = join(folder, 'data', 'secret')
    expect(readFileSync(file, 'utf8')).toBe(first.secret)
    expect(statSync(file).mode & 0o777).toBe(0o600)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
})
