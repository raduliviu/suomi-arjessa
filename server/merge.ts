import { furthest } from '../src/lib/progress.ts'
import type { StepRow } from './db.ts'
import type { CardJson } from './schemas.ts'

export interface Progress {
  cards: Record<string, CardJson>
  /** By chapter, then by step. */
  steps: Record<string, Record<string, StepRow>>
}

const reviewed = (card: CardJson) => (card.last_review ? Date.parse(card.last_review) : -Infinity)

/** The one reviewed last. If that's a tie, the one with more reviews. */
function newer(a: CardJson, b: CardJson): CardJson {
  const [x, y] = [reviewed(a), reviewed(b)]
  return (x === y ? b.reps > a.reps : y > x) ? b : a
}
/** Done if either is done, otherwise the further place. */
const further = (a: StepRow, b: StepRow): StepRow => ({
  ...furthest(a, b),
  updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
})
function join<T>(a: Record<string, T>, b: Record<string, T>, pick: (a: T, b: T) => T): Record<string, T> {
  const result = { ...a }
  for (const [id, value] of Object.entries(b)) result[id] = Object.hasOwn(a, id) ? pick(a[id]!, value) : value
  return result
}

/** One person's progress from two places. The order doesn't matter, and doing it twice changes nothing. */
export const merge = (a: Progress, b: Progress): Progress => ({
  cards: join(a.cards, b.cards, newer),
  steps: join(a.steps, b.steps, (x, y) => join(x, y, further)),
})
