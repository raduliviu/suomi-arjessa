import { readdirSync, readFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'

const folder = new URL('./migrations/', import.meta.url)

/** Runs each new file in `migrations/` once, in order. Copies an existing database first. Returns what it ran. */
export function migrate(db: DatabaseSync, path: string): string[] {
  const existing = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table'").get()!.n !== 0
  db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL) STRICT')
  const done = new Set(
    db
      .prepare('SELECT name FROM migrations')
      .all()
      .map((r) => r.name),
  )
  const waiting = readdirSync(folder)
    .filter((f) => f.endsWith('.sql') && !done.has(f))
    .sort()
  if (existing && waiting[0] && path !== ':memory:') copyOnce(db, `${path}.before-${waiting[0].slice(0, 3)}`)
  for (const name of waiting) {
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(readFileSync(new URL(name, folder), 'utf8'))
      db.prepare('INSERT INTO migrations VALUES (?, ?)').run(name, new Date().toISOString())
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  return waiting
}

/** A copy left by an earlier failed try holds the same data, so it is kept. */
function copyOnce(db: DatabaseSync, to: string) {
  try {
    db.prepare('VACUUM INTO ?').run(to)
  } catch (e) {
    if (!/already exists/.test(String(e))) throw e
  }
}
