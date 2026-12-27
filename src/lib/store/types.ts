import type { StepId } from '../../../content/steps.ts'
import type { Card } from '../review.ts'

export interface StepState {
  done: boolean
  position: number
  updatedAt: string
}
export interface Flag {
  id: string
  text: string
  note: string
  page: string
  createdAt: string
}
export interface User {
  id: string
  email: string
  /** May open the list of Finnish to check. */
  isOwner: boolean
}
export interface AppState {
  /** Undefined for a guest. */
  user?: User
  cards: Record<string, Card>
  /** By chapter, then by step. */
  steps: Record<string, Partial<Record<StepId, StepState>>>
  flags: Flag[]
}

/** `locked`: the session ended. `refused`: the server turned a change down, and it was dropped. */
export type SaveStatus = 'ok' | 'retrying' | 'refused' | 'locked'
export interface Store {
  kind: 'guest' | 'account'
  /** False when this browser refuses to keep anything. */
  readonly keeps: boolean
  /** undefined means not signed in. */
  load: () => Promise<AppState | undefined>
  saveCard: (wordId: string, card: Card) => void
  saveStep: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  addFlag: (flag: Flag) => void
  removeFlag: (id: string) => void
  /** How many changes are not yet confirmed. */
  pending: () => number
  /** Tries to send everything now. True when nothing is left. */
  flush: () => Promise<boolean>
  onStatus: (listener: (s: SaveStatus) => void) => void
}
