import { z } from 'zod'

const count = z.number().int().min(0)

/** A review card, as ts-fsrs makes it, with dates as text. */
export const cardSchema = z.object({
  due: z.iso.datetime(),
  // Other values can't come from a review, and get a word stuck.
  stability: z.number().positive(),
  difficulty: z.number().min(1).max(10),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  learning_steps: count,
  reps: count,
  lapses: count,
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  last_review: z.iso.datetime().optional(),
})
export type CardJson = z.infer<typeof cardSchema>

/** A guest's progress. Each word and step is checked by itself, so one bad one doesn't stop the rest. */
export const guestSchema = z.object({
  cards: z.record(z.string(), z.unknown()),
  steps: z.record(z.string(), z.unknown()),
})
export const stepSchema = z.object({ done: z.boolean(), position: count.max(1000) })

export const reportSchema = z.object({
  /** Read along sends its whole conversation. */
  text: z.string().min(1).max(2000),
  note: z.string().max(300),
  /** An address inside the app. */
  page: z
    .string()
    .max(300)
    .regex(/^\/(?![/\\])/),
})

/** Asking for a sign-in code. Better Auth has more types, which this app doesn't use. */
export const codeSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  type: z.literal('sign-in'),
})
export const deleteSchema = z.object({ code: z.string() })
export const enterSchema = z.object({ email: z.string().trim().toLowerCase(), otp: z.string() })

/** A step as a browser saved it, with the time. */
export const savedStepSchema = stepSchema.extend({ updatedAt: z.iso.datetime() })
