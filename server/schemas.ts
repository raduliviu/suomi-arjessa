import { z } from 'zod'

const count = z.number().int().min(0)

/** A review card, as ts-fsrs makes it, with dates as text. */
export const cardSchema = z.object({
  due: z.iso.datetime(),
  stability: z.number(),
  difficulty: z.number(),
  elapsed_days: z.number(),
  scheduled_days: z.number(),
  learning_steps: count,
  reps: count,
  lapses: count,
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  last_review: z.iso.datetime().optional(),
})
export type CardJson = z.infer<typeof cardSchema>

export const stepSchema = z.object({ done: z.boolean(), position: count.max(1000) })

export const flagSchema = z.object({
  id: z.string().regex(/^[\w-]{1,64}$/),
  text: z.string(),
  note: z.string(),
  page: z.string(),
  createdAt: z.iso.datetime(),
})

export const loginSchema = z.object({ passcode: z.string() })
