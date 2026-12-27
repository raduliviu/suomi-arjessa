import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vite-plus/test'
import { openDb } from '../server/db.ts'
import { migrate } from '../server/migrate.ts'

let folder: string, path: string
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'suomi-db-'))
  path = join(folder, 'progress.db')
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const flag = { id: 'f1', text: 'kaksi teetä', note: 'hm', createdAt: '2026-12-26T10:00:00.000Z' }
function oldDatabase() {
  const db = new DatabaseSync(path)
  db.exec('CREATE TABLE items (kind TEXT, id TEXT, json TEXT NOT NULL, PRIMARY KEY (kind, id))')
  const put = db.prepare('INSERT INTO items VALUES (?, ?, ?)')
  put.run('card', 'kahvi', JSON.stringify({ due: '2026-12-27', reps: 2 }))
  put.run('step', 'listen', JSON.stringify({ done: true, position: 0 }))
  put.run('step', 'phrases', JSON.stringify({ done: false, position: 8 }))
  put.run('flag', 'f1', JSON.stringify(flag))
  db.close()
}
const copies = () => readdirSync(folder).filter((f) => f.includes('before'))

test('old progress moves into the café chapter', () => {
  oldDatabase()
  const db = openDb(path)
  expect(db.reports()).toEqual([{ ...flag, page: '' }])
  db.raw.exec("INSERT INTO user VALUES ('me', '', 'me@example.com', 1, NULL, '', '')")
  db.adoptOld('me')
  const state = db.state('me')
  expect(state.cards).toEqual({ kahvi: { due: '2026-12-27', reps: 2 } })
  expect(state.steps.cafe!.phrases).toMatchObject({ done: false, position: 8 })
  expect(state.steps.cafe!.listen).toMatchObject({ done: true, position: 0 })
  expect(new Date(state.steps.cafe!.phrases!.updatedAt).getTime()).toBeGreaterThan(Date.now() - 60_000)
  db.close()
})
test('the old file is copied first', () => {
  oldDatabase()
  openDb(path).close()
  const copy = new DatabaseSync(join(folder, 'progress.db.before-001'), { readOnly: true })
  expect(copy.prepare('SELECT count(*) AS n FROM items').get()).toEqual({ n: 4 })
  copy.close()
})
test('opening twice changes nothing', () => {
  oldDatabase()
  openDb(path).close()
  const before = copies()
  const again = new DatabaseSync(path)
  expect(migrate(again, path)).toEqual([])
  again.close()
  expect(copies()).toEqual(before)
})
test('a new database needs no copy', () => {
  openDb(path).close()
  expect(existsSync(path)).toBe(true)
  expect(copies()).toEqual([])
})
test('passcode progress survives the move to accounts', () => {
  const before = new DatabaseSync(path)
  for (const name of ['001-progress-per-chapter.sql', '002-flag-page.sql'])
    before.exec(readFileSync(new URL(`../server/migrations/${name}`, import.meta.url), 'utf8'))
  before.exec(`CREATE TABLE migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL) STRICT;
    INSERT INTO migrations VALUES ('001-progress-per-chapter.sql', ''), ('002-flag-page.sql', '');
    INSERT INTO cards VALUES ('shared', 'kahvi', '{"reps":2}');
    INSERT INTO steps VALUES ('shared', 'cafe', 'listen', 1, 0, '2026-12-26T10:00:00.000Z');`)
  before.close()
  const db = openDb(path)
  expect(db.raw.prepare('SELECT word_id, json FROM old_cards').all()).toEqual([
    { word_id: 'kahvi', json: '{"reps":2}' },
  ])
  expect(db.raw.prepare('SELECT step_id, done FROM old_steps').all()).toEqual([{ step_id: 'listen', done: 1 }])
  expect(copies()).toEqual(['progress.db.before-003'])
  db.close()
})
test('people are kept apart', () => {
  const db = openDb(':memory:')
  for (const id of ['a', 'b'])
    db.raw.prepare("INSERT INTO user VALUES (?, '', ?, 1, NULL, '', '')").run(id, `${id}@example.com`)
  const now = new Date('2026-12-27T10:00:00Z')
  db.saveCard('a', 'kahvi', { reps: 1 })
  db.saveStep('a', 'cafe', 'listen', { done: true, position: 0 }, now)
  expect(db.state('b')).toEqual({ cards: {}, steps: {} })
  expect(db.state('a')).toEqual({
    cards: { kahvi: { reps: 1 } },
    steps: { cafe: { listen: { done: true, position: 0, updatedAt: now.toISOString() } } },
  })
})
test('a failed change leaves the database as it was', () => {
  const db = new DatabaseSync(path)
  // An old table with unreadable contents, so copying it fails partway.
  db.exec(
    "CREATE TABLE items (kind TEXT, id TEXT, json TEXT NOT NULL); INSERT INTO items VALUES ('card', 'kahvi', '{}'), ('step', 'phrases', '{oops')",
  )
  expect(() => migrate(db, path)).toThrow()
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
    .all()
    .map((t) => t.name)
  expect(tables.filter((t) => t !== 'migrations')).toEqual(['items'])
  expect(db.prepare('SELECT count(*) AS n FROM items').get()).toEqual({ n: 2 })
  db.close()
})

test('a database another program is using for a moment is waited for', async () => {
  const db = openDb(path)
  const holdIt = `
    const { DatabaseSync } = require('node:sqlite')
    const db = new DatabaseSync(process.argv[1])
    db.exec('BEGIN EXCLUSIVE')
    console.log('held')
    setTimeout(() => db.exec('COMMIT'), 300)`
  const other = spawn(process.execPath, ['-e', holdIt, path], { stdio: ['ignore', 'pipe', 'inherit'] })
  const ended = once(other, 'exit')
  await once(other.stdout, 'data')
  expect(db.state('ann')).toEqual({ cards: {}, steps: {} })
  await ended
  db.close()
})
