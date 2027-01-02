import type { ComponentType } from 'react'
import type { Chapter } from '../../content/types.ts'
import { cafeParts } from './cafe/index.ts'
import { helloParts } from './hello/index.ts'

/** What a chapter brings beside its texts. */
export interface ChapterParts {
  /** The drawing at the top of its page. */
  Scene: ComponentType
  /** Where its grammar pattern can be tried out, with the rule. */
  PatternPractice: ComponentType<{ chapter: Chapter }>
  RolePlay: ComponentType<{ chapter: Chapter }>
}

const parts: Record<string, ChapterParts> = { hello: helloParts, cafe: cafeParts }
export const partsOf = (chapterId: string): ChapterParts => parts[chapterId]!
