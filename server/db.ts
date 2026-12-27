import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export interface Flag {
  id: string
  text: string
  note: string
  createdAt: string
}

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('CREATE TABLE IF NOT EXISTS items (kind TEXT, id TEXT, json TEXT NOT NULL, PRIMARY KEY (kind, id))')
  const put = db.prepare('INSERT INTO items VALUES (?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET json = excluded.json')
  const all = db.prepare('SELECT id, json FROM items WHERE kind = ? ORDER BY rowid')
  const del = db.prepare('DELETE FROM items WHERE kind = ? AND id = ?')
  const read = (kind: string) =>
    (all.all(kind) as { id: string; json: string }[]).map((r) => [r.id, JSON.parse(r.json)] as const)
  return {
    save: (kind: 'card' | 'step' | 'flag', id: string, value: unknown) => {
      put.run(kind, id, JSON.stringify(value))
    },
    remove: (kind: 'flag', id: string) => {
      del.run(kind, id)
    },
    state: () => ({
      cards: Object.fromEntries(read('card')),
      steps: Object.fromEntries(read('step')),
      flags: read('flag').map(([, f]) => f as Flag),
    }),
  }
}
export type Db = ReturnType<typeof openDb>
