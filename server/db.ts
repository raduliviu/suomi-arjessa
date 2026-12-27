import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { migrate } from './migrate.ts'

/** The passcode holder, until people have accounts. */
export const SHARED = 'shared'

export interface Flag {
  id: string
  text: string
  note: string
  /** The address it was reported from, or empty. */
  page: string
  createdAt: string
}
export interface StepRow {
  done: boolean
  position: number
  updatedAt: string
}

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  migrate(db, path)

  const cards = db.prepare('SELECT word_id, json FROM cards WHERE user_id = ? ORDER BY rowid')
  const steps = db.prepare('SELECT * FROM steps WHERE user_id = ? ORDER BY rowid')
  const flags = db.prepare(
    'SELECT id, text, note, page, created_at AS createdAt FROM flags WHERE user_id = ? ORDER BY created_at, rowid',
  )
  const putCard = db.prepare(
    'INSERT INTO cards VALUES (?, ?, ?) ON CONFLICT (user_id, word_id) DO UPDATE SET json = excluded.json',
  )
  const putStep = db.prepare(
    `INSERT INTO steps VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, chapter_id, step_id)
     DO UPDATE SET done = excluded.done, position = excluded.position, updated_at = excluded.updated_at`,
  )
  const putFlag = db.prepare(
    `INSERT INTO flags (user_id, id, text, note, page, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, id) DO UPDATE SET text = excluded.text, note = excluded.note`,
  )
  const dropFlag = db.prepare('DELETE FROM flags WHERE user_id = ? AND id = ?')

  const old = {
    session: db.prepare('DELETE FROM session WHERE expiresAt <= ?'),
    verification: db.prepare('DELETE FROM verification WHERE expiresAt <= ?'),
    rateLimit: db.prepare('DELETE FROM rateLimit WHERE lastRequest <= ?'),
    uses: db.prepare('DELETE FROM uses WHERE at <= ?'),
  }

  return {
    /** For the parts that bring their own queries. */
    raw: db,
    /** Removes ended sessions and codes, and counts that no longer matter. */
    tidy(now: Date) {
      old.session.run(now.toISOString())
      old.verification.run(now.toISOString())
      old.rateLimit.run(+now - 24 * 60 * 60 * 1000)
      old.uses.run(+now - 60 * 60 * 1000)
    },
    state(userId: string) {
      const byChapter: Record<string, Record<string, StepRow>> = {}
      for (const r of steps.all(userId) as Record<string, string | number>[]) {
        const chapter = (byChapter[r.chapter_id!] ??= {})
        chapter[r.step_id!] = {
          done: r.done === 1,
          position: Number(r.position),
          updatedAt: String(r.updated_at),
        }
      }
      const words = cards.all(userId) as { word_id: string; json: string }[]
      return {
        cards: Object.fromEntries(words.map((r) => [r.word_id, JSON.parse(r.json) as unknown])),
        steps: byChapter,
        flags: flags.all(userId).map((f) => ({ ...f }) as unknown as Flag),
      }
    },
    saveCard(userId: string, wordId: string, card: unknown) {
      putCard.run(userId, wordId, JSON.stringify(card))
    },
    saveStep(userId: string, chapterId: string, stepId: string, step: { done: boolean; position: number }, now: Date) {
      putStep.run(userId, chapterId, stepId, step.done ? 1 : 0, step.position, now.toISOString())
    },
    addFlag(userId: string, flag: Flag) {
      putFlag.run(userId, flag.id, flag.text, flag.note, flag.page, flag.createdAt)
    },
    removeFlag(userId: string, id: string) {
      dropFlag.run(userId, id)
    },
    close: () => db.close(),
  }
}
export type Db = ReturnType<typeof openDb>
