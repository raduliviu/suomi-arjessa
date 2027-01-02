import { builtChapters, canReview } from '../../content/chapters.ts'
import { STEP_IDS, type StepId } from '../../content/steps.ts'
import type { Chapter, Word } from '../../content/types.ts'
import { lessonFor, patternFor } from './lesson.ts'
import { dueIds } from './review.ts'
import type { AppState, StepState } from './store/types.ts'

const firstOpen = (state: AppState, chapterId: string): StepId | undefined =>
  STEP_IDS.find((id) => !state.steps[chapterId]?.[id]?.done)

/** Where to go on: the unfinished chapter used last, or else the earliest unfinished one. */
export function nextStep(
  state: AppState,
  built: Chapter[] = builtChapters,
): { chapter: Chapter; stepId: StepId } | undefined {
  const lastUsed = (c: Chapter) =>
    Math.max(0, ...Object.values(state.steps[c.id] ?? {}).map((s) => Date.parse(s.updatedAt) || 0))
  // Sorting keeps the path's order for chapters that were never opened.
  const [chapter] = built.filter((c) => firstOpen(state, c.id)).sort((a, b) => lastUsed(b) - lastUsed(a))
  return chapter && { chapter, stepId: firstOpen(state, chapter.id)! }
}

/** Where someone left off, for steps that remember it. */
export function placeIn(state: AppState, chapter: Chapter, stepId: StepId): { at: number; of: number } | undefined {
  const step = state.steps[chapter.id]?.[stepId]
  if (!step || step.done || step.position < 1) return undefined
  const place = (at: number, of: number) => ({ at: Math.min(at, of), of })
  if (stepId === 'phrases') return place(step.position + 1, lessonFor(chapter).length)
  // Its explanation is position 0, so what follows counts from 1.
  if (stepId === 'pattern') return place(step.position, patternFor(chapter).length)
  return undefined
}

/** A step only moves forward. A tab left open since earlier may be behind what is saved. */
export function furthest(saved: StepState | undefined, now: { done: boolean; position: number }) {
  const done = now.done || !!saved?.done
  return { done, position: done ? 0 : Math.max(now.position, saved?.position ?? 0) }
}

export const doneCount = (state: AppState, chapterId: string): number =>
  STEP_IDS.filter((id) => state.steps[chapterId]?.[id]?.done).length

export const hasProgress = (state: AppState): boolean =>
  Object.keys(state.cards).length > 0 || Object.values(state.steps).some((s) => Object.keys(s).length > 0)

/** Words and rules ready for review. Skips saved ones that are no longer in any chapter. */
export const dueItems = (state: Pick<AppState, 'cards'>, now: Date): string[] =>
  dueIds(state.cards, now).filter(canReview)

/** Every word answered at least once, by chapter. */
export const practised = (state: AppState): { chapter: Chapter; words: Word[] }[] =>
  builtChapters
    .map((chapter) => ({ chapter, words: chapter.words.filter((w) => Object.hasOwn(state.cards, w.id)) }))
    .filter((c) => c.words.length > 0)

/** About three a minute. */
export const reviewMinutes = (count: number): number => Math.max(1, Math.ceil(count / 3))
