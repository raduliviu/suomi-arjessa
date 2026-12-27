/** The steps of every chapter, in order. The app and the server both use this list. */
export const STEP_IDS = ['listen', 'phrases', 'pattern', 'ear', 'roleplay', 'quick', 'mission'] as const
export type StepId = (typeof STEP_IDS)[number]
