/** The steps of every chapter, in order. */
export const STEP_IDS = ['listen', 'phrases', 'pattern', 'roleplay', 'quick', 'mission'] as const
export type StepId = (typeof STEP_IDS)[number]

/**
 * Every step people may have progress in. Ear training is on hold until the app has good sound.
 * What someone did in it is kept, for when it returns.
 */
export const SAVED_STEP_IDS = [...STEP_IDS, 'ear'] as const
export type SavedStepId = (typeof SAVED_STEP_IDS)[number]
