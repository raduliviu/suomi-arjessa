import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { merge, type Progress } from './merge.ts'
import { migrate } from './migrate.ts'
import type { CardJson } from './schemas.ts'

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

  /** The queries for one pair of tables: `old_` ones hold what the passcode holder saved. */
  const tables = (prefix: '' | 'old_') => ({
    cards: db.prepare(`SELECT word_id, json FROM ${prefix}cards WHERE user_id = ? ORDER BY rowid`),
    steps: db.prepare(`SELECT * FROM ${prefix}steps WHERE user_id = ? ORDER BY rowid`),
    putCard: db.prepare(
      `INSERT INTO ${prefix}cards VALUES (?, ?, ?) ON CONFLICT (user_id, word_id) DO UPDATE SET json = excluded.json`,
    ),
    putStep: db.prepare(
      `INSERT INTO ${prefix}steps VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (user_id, chapter_id, step_id)
       DO UPDATE SET done = excluded.done, position = excluded.position, updated_at = excluded.updated_at`,
    ),
  })
  const [own, old] = [tables(''), tables('old_')]
  const of = (userId: string) => (userId === SHARED ? old : own)

  const flags = db.prepare(
    'SELECT id, text, note, page, created_at AS createdAt FROM flags WHERE user_id = ? ORDER BY created_at, rowid',
  )
  const putFlag = db.prepare(
    `INSERT INTO flags (user_id, id, text, note, page, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, id) DO UPDATE SET text = excluded.text, note = excluded.note`,
  )
  const dropFlag = db.prepare('DELETE FROM flags WHERE user_id = ? AND id = ?')

  const ended = {
    session: db.prepare('DELETE FROM session WHERE expiresAt <= ?'),
    verification: db.prepare('DELETE FROM verification WHERE expiresAt <= ?'),
    rateLimit: db.prepare('DELETE FROM rateLimit WHERE lastRequest <= ?'),
    uses: db.prepare('DELETE FROM uses WHERE at <= ?'),
  }

  const emailOf = db.prepare('SELECT email FROM user WHERE id = ?')
  const dropCodes = db.prepare('DELETE FROM verification WHERE identifier = ?')
  const dropUses = db.prepare('DELETE FROM uses WHERE key = ?')
  const dropUser = db.prepare('DELETE FROM user WHERE id = ?')

  /** Everything in `work` is saved, or nothing. */
  const together = <T>(work: () => T): T => {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = work()
      db.exec('COMMIT')
      return result
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  const progress = (userId: string): Progress => {
    const steps: Progress['steps'] = {}
    for (const r of of(userId).steps.all(userId) as Record<string, string | number>[]) {
      const chapter = (steps[r.chapter_id!] ??= {})
      chapter[r.step_id!] = { done: r.done === 1, position: Number(r.position), updatedAt: String(r.updated_at) }
    }
    const words = of(userId).cards.all(userId) as { word_id: string; json: string }[]
    return { cards: Object.fromEntries(words.map((r) => [r.word_id, JSON.parse(r.json) as CardJson])), steps }
  }
  const putStep = (userId: string, chapterId: string, stepId: string, s: StepRow) =>
    of(userId).putStep.run(userId, chapterId, stepId, s.done ? 1 : 0, s.position, s.updatedAt)
  const combine = (userId: string, other: Progress): Progress => {
    const result = merge(progress(userId), other)
    for (const [wordId, card] of Object.entries(result.cards)) own.putCard.run(userId, wordId, JSON.stringify(card))
    for (const [chapterId, steps] of Object.entries(result.steps))
      for (const [stepId, step] of Object.entries(steps)) putStep(userId, chapterId, stepId, step)
    return result
  }

  return {
    /** For the parts that bring their own queries. */
    raw: db,
    /** Removes ended sessions and codes, and counts that no longer matter. */
    tidy(now: Date) {
      ended.session.run(now.toISOString())
      ended.verification.run(now.toISOString())
      ended.rateLimit.run(+now - 24 * 60 * 60 * 1000)
      ended.uses.run(+now - 60 * 60 * 1000)
    },
    state(userId: string) {
      return { ...progress(userId), flags: flags.all(userId).map((f) => ({ ...f }) as unknown as Flag) }
    },
    saveCard(userId: string, wordId: string, card: unknown) {
      of(userId).putCard.run(userId, wordId, JSON.stringify(card))
    },
    saveStep(userId: string, chapterId: string, stepId: string, step: { done: boolean; position: number }, now: Date) {
      putStep(userId, chapterId, stepId, { ...step, updatedAt: now.toISOString() })
    },
    /** Adds progress from somewhere else to someone's own, and returns the result. */
    combine: (userId: string, other: Progress): Progress => together(() => combine(userId, other)),
    /** Gives someone what the passcode holder saved. There is nothing left to give the second time. */
    adoptOld(userId: string) {
      together(() => {
        combine(userId, progress(SHARED))
        db.exec('DELETE FROM old_cards; DELETE FROM old_steps')
      })
    },
    /** Removes someone and everything that is theirs. */
    deleteUser(userId: string) {
      together(() => {
        const email = String(emailOf.get(userId)?.email)
        dropCodes.run(`sign-in-otp-${email}`)
        dropUses.run(`code:${email}`)
        // Sessions, words and steps go with the person.
        dropUser.run(userId)
      })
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
