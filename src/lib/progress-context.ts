import { createContext, useContext } from 'react'
import type { StepId } from '../../content/steps.ts'
import type { Problem } from './auth.ts'
import type { Result } from './answer.ts'
import type { AppState, SaveStatus, Store } from './store/types.ts'

/** Everything a page can know and change about the learner's progress. */
export interface Progress {
  state: AppState
  kind: Store['kind']
  /** False when this browser can't keep a guest's progress. */
  keeps: boolean
  status: SaveStatus
  /** The session ended by itself. It was noticed while saving answers, or when signing out everywhere. */
  signedOut?: 'saving' | 'everywhere'
  /** A guest's progress that couldn't be moved into the account, so far or at all. */
  left?: 'retry' | 'refused'
  gradeWord: (wordId: string, result: Result) => void
  /** Saves how far someone got in a step. Never moves it back. */
  advance: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  /** Saves a step exactly as given, so it can also be undone. */
  setStep: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  /** Resolves to a problem, or undefined when it worked. */
  signIn: (email: string, code: string) => Promise<Problem | undefined>
  /** Sends what is waiting. True when nothing is left. */
  flush: () => Promise<boolean>
  /** Forgets any changes that are still waiting. */
  signOut: (everywhere?: boolean) => Promise<void>
  /** Resolves to a problem, or undefined when everything is gone. */
  deleteAccount: (code: string) => Promise<Problem | undefined>
  clearGuest: () => void
}
export const ProgressContext = createContext<Progress | null>(null)
export const useProgress = () => useContext(ProgressContext)!
