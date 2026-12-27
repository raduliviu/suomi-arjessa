import { createContext, useContext } from 'react'
import type { StepId } from '../../content/steps.ts'
import type { Result } from './answer.ts'
import type { AppState } from './store/types.ts'

export type Screen = 'home' | StepId | 'review' | 'flags'
export interface AppApi {
  state: AppState
  go: (screen: Screen) => void
  gradeWord: (wordId: string, result: Result) => void
  setStep: (chapterId: string, stepId: StepId, step: { done: boolean; position: number }) => void
  flag: (text: string, note: string) => void
  unflag: (id: string) => void
}
export const AppContext = createContext<AppApi | null>(null)
export const useApp = () => useContext(AppContext)!
