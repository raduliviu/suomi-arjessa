export type StepId = 'words' | 'grammar' | 'practice' | 'roleplay' | 'mission'

export interface Word {
  id: string
  fi: string
  en: string
  group: string
  /** Everyday spoken form, for recognition. */
  spoken?: string
  note?: string
}

interface ExerciseBase { id: string; wordId: string }
export type Exercise =
  | (ExerciseBase & { kind: 'listen'; say: string; options: string[]; answer: string })
  | (ExerciseBase & { kind: 'gap'; before: string; after: string; base: string; answers: string[]; en: string; why: string })
  | (ExerciseBase & { kind: 'type'; prompt: string; answers: string[]; why?: string })
  | (ExerciseBase & { kind: 'say'; say: string; en: string })

/** `ending` is what gets added to `base` after a number above one. */
export interface CountingExample { base: string; ending: string; en: string }

export interface Chapter {
  id: string
  title: string
  titleFi: string
  words: Word[]
  counting: CountingExample[]
  exercises: Exercise[]
  mission: { task: string; script: { fi: string; en: string }[] }
}
