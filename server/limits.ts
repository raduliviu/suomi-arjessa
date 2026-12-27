import type { DatabaseSync } from 'node:sqlite'

export interface Rule {
  max: number
  /** Seconds. At most an hour, because older uses are forgotten. */
  within: number
}

/** Counts how often something was done. Kept in the database, so a restart doesn't reset it. */
export function limits(db: DatabaseSync) {
  const add = db.prepare('INSERT INTO uses VALUES (?, ?)')
  const nth = db.prepare('SELECT at FROM uses WHERE key = ? AND at > ? ORDER BY at DESC LIMIT 1 OFFSET ?')
  const drop = db.prepare('DELETE FROM uses WHERE rowid = (SELECT max(rowid) FROM uses WHERE key = ?)')
  return {
    /** Records one use and returns 0. Or records nothing and returns the seconds to wait. */
    take: (key: string, rules: Rule[], now: Date): number => {
      let wait = 0
      for (const { max, within } of rules) {
        const start = +now - within * 1000
        const oldest = nth.get(key, start, max - 1)
        if (oldest) wait = Math.max(wait, Math.ceil((Number(oldest.at) - start) / 1000))
      }
      if (wait === 0) add.run(key, +now)
      return wait
    },
    /** Forgets the newest use, for something that didn't work out. */
    giveBack: (key: string) => void drop.run(key),
  }
}
