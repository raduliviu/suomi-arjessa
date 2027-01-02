import type { StepId } from './steps.ts'

export interface Word {
  id: string
  fi: string
  en: string
  /** Everyday spoken form, for recognition. */
  spoken?: string
  note?: string
  /** Something staff say to you: only needs to be understood, not produced. */
  receptive?: boolean
}
export interface Choice {
  question: string
  options: string[]
  answer: string
}
export interface Line {
  who: 'staff' | 'you'
  fi: string
  en: string
  spoken?: string
}

interface ExerciseBase {
  id: string
  wordId: string
}
export type Exercise =
  | (ExerciseBase & { kind: 'choose'; say: string; options: string[]; answer: string })
  | (ExerciseBase & { kind: 'gap'; before: string; base: string; answers: string[]; en: string; why: string })
  | (ExerciseBase & { kind: 'type'; prompt: string; answers: string[] })
  | (ExerciseBase & { kind: 'build'; prompt: string; tiles: string[]; answers: string[] })

/** `ending` is what gets added to `base` after a number above one. */
export interface CountingExample {
  base: string
  ending: string
  en: string
}

export interface Chapter {
  id: string
  title: string
  titleFi: string
  /** What you can do by the end, in one sentence. */
  outcome: string
  /** What each step is called here. */
  steps: Record<StepId, { name: string; about: string }>
  conversation: { lines: Line[]; gist: Choice; detail: Choice }
  words: Word[]
  groups: { title: string; ids: string[] }[]
  noticing: { pairs: [string, string][]; ask: Choice }
  counting: CountingExample[]
  gaps: Exercise[]
  /** A line about saying the words, shown with the first one. */
  soundTip?: string
  quick: string[]
  mission: { task: string; script: { fi: string; en: string }[]; rescue: { fi: string; en: string } }
}
