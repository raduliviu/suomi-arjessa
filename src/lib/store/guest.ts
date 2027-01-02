import { SAVED_STEP_IDS } from '../../../content/steps.ts'
import type { GuestProgress } from '../combine.ts'
import { reviveCard, type Card } from '../review.ts'
import type { AppState, StepState, Store } from './types.ts'

/** Where a guest's progress is kept in the browser. */
export const KEY = 'suomi-guest'
type Saved = Pick<AppState, 'cards' | 'steps'>

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const readCard = (v: unknown): Card | undefined => {
  if (!isObject(v) || typeof v.due !== 'string') return undefined
  const card = reviveCard(v as unknown as Parameters<typeof reviveCard>[0])
  const dates = [card.due, card.last_review].every((d) => Number.isFinite(d?.getTime()))
  const counts = [card.reps, card.lapses, card.learning_steps].every((n) => Number.isInteger(n) && n >= 0)
  const memory = card.stability > 0 && card.difficulty >= 1 && card.difficulty <= 10
  // Saved words have all been answered, so none is in state 0, "new".
  return dates && counts && memory && [1, 2, 3].includes(card.state) ? card : undefined
}
const readStep = (v: unknown): StepState | undefined =>
  isObject(v) &&
  typeof v.done === 'boolean' &&
  Number.isInteger(v.position) &&
  +(v.position as number) >= 0 &&
  typeof v.updatedAt === 'string'
    ? { done: v.done, position: v.position as number, updatedAt: v.updatedAt }
    : undefined

/** Keeps whatever is readable. A damaged item is left out, the rest stays. */
function parse(text: string | null): Saved {
  const result: Saved = { cards: {}, steps: {} }
  let saved: unknown
  try {
    saved = JSON.parse(text ?? 'null')
  } catch {
    return result
  }
  if (!isObject(saved) || saved.version !== 1) return result
  for (const [id, value] of Object.entries(isObject(saved.cards) ? saved.cards : {})) {
    const card = readCard(value)
    if (card) result.cards[id] = card
  }
  for (const [chapterId, steps] of Object.entries(isObject(saved.steps) ? saved.steps : {})) {
    if (!isObject(steps)) continue
    const chapter: AppState['steps'][string] = {}
    for (const id of SAVED_STEP_IDS) {
      const step = readStep(steps[id])
      if (step) chapter[id] = step
    }
    result.steps[chapterId] = chapter
  }
  return result
}

/** Progress of someone without an account. It never leaves this browser. */
export function guestStore(
  storage: Storage | undefined,
  now: () => Date = () => new Date(),
): Store & {
  current: () => AppState
  clear: () => void
  copy: () => { text: string; progress: GuestProgress } | undefined
  clearIf: (text: string) => boolean
} {
  let keeps = false
  // Used only when the browser refuses to keep anything, so this visit still works.
  let memory: Saved = { cards: {}, steps: {} }
  try {
    storage!.setItem(`${KEY}-test`, '1')
    storage!.removeItem(`${KEY}-test`)
    keeps = true
  } catch {
    /* storage is blocked or full */
  }

  const read = (): Saved => (keeps ? parse(storage!.getItem(KEY)) : memory)
  // Reads first every time, because another tab may have saved something since.
  const change = (edit: (saved: Saved) => void) => {
    const saved = read()
    edit(saved)
    memory = saved
    if (!keeps) return
    try {
      storage!.setItem(KEY, JSON.stringify({ version: 1, ...saved }))
    } catch {
      keeps = false
    }
  }

  /** What is saved, as text, to notice any change to it. */
  const text = () => (keeps ? (storage!.getItem(KEY) ?? '') : JSON.stringify(memory))
  const clear = () => {
    memory = { cards: {}, steps: {} }
    try {
      storage?.removeItem(KEY)
    } catch {
      /* nothing was kept */
    }
  }
  const current = (): AppState => structuredClone(read())

  return {
    kind: 'guest',
    get keeps() {
      return keeps
    },
    load: async () => current(),
    /** What is saved at this moment, including by other tabs. */
    current,
    saveCard: (wordId, card) =>
      change((s) => {
        s.cards[wordId] = card
      }),
    saveStep: (chapterId, stepId, { done, position }) =>
      change((s) => {
        s.steps[chapterId] = { ...s.steps[chapterId], [stepId]: { done, position, updatedAt: now().toISOString() } }
      }),
    pending: () => 0,
    flush: async () => true,
    onStatus: () => {},
    clear,
    /** Everything there is to bring to an account. Undefined when there is nothing. */
    copy() {
      const progress = read()
      const some = [progress.cards, ...Object.values(progress.steps)].some((v) => Object.keys(v).length > 0)
      return some ? { text: text(), progress: structuredClone(progress) } : undefined
    },
    /** Clears a copy that was brought along. Does nothing if something was added since. */
    clearIf(copied) {
      if (text() !== copied) return false
      clear()
      return true
    },
  }
}
