import { cafe } from './cafe.ts'
import { hello } from './hello.ts'
import type { Chapter, Drill, GrammarTopic, Word } from './types.ts'

export interface ChapterEntry {
  id: string
  number: number
  stage: 1 | 2 | 3
  title: string
  /** What you can do after it. */
  canDo: string
  /** Missing until the chapter is written. */
  chapter?: Chapter
}

export const stages: { number: 1 | 2 | 3; name: string }[] = [
  { number: 1, name: 'First contact' },
  { number: 2, name: 'Daily life' },
  { number: 3, name: 'Getting by' },
]

/** The whole path, from docs/a1-curriculum.md. Ids are saved in people's progress, so don't change them. */
export const chapters: ChapterEntry[] = [
  { id: 'hello', number: 1, stage: 1, title: 'Hello!', canDo: 'Introduce yourself', chapter: hello },
  { id: 'cafe', number: 2, stage: 1, title: 'At the café', canDo: 'Order and pay', chapter: cafe },
  { id: 'family', number: 3, stage: 1, title: 'Family and people', canDo: 'Talk about your family' },
  { id: 'home', number: 4, stage: 1, title: 'My home', canDo: 'Describe where you live' },
  { id: 'day', number: 5, stage: 2, title: 'My day', canDo: 'Describe a normal day' },
  { id: 'food', number: 6, stage: 2, title: 'Food shopping', canDo: 'Shop and ask for things' },
  { id: 'town', number: 7, stage: 2, title: 'Around town', canDo: 'Travel and follow directions' },
  { id: 'weather', number: 8, stage: 2, title: 'Weather and clothes', canDo: 'Make small talk, buy clothes' },
  { id: 'doctor', number: 9, stage: 3, title: 'At the doctor', canDo: "Book a visit, say what's wrong" },
  { id: 'plans', number: 10, stage: 3, title: 'Free time and plans', canDo: 'Invite, accept, decline' },
  { id: 'work', number: 11, stage: 3, title: 'Work and study', canDo: 'Say what you do' },
  { id: 'services', number: 12, stage: 3, title: 'Getting things done', canDo: 'Handle forms and services' },
]

export const builtChapters: Chapter[] = chapters.flatMap((c) => c.chapter ?? [])

export const findChapter = (id: string): Chapter | undefined => builtChapters.find((c) => c.id === id)

export function findWord(id: string): { word: Word; chapter: Chapter } | undefined {
  for (const chapter of builtChapters) {
    const word = chapter.words.find((w) => w.id === id)
    if (word) return { word, chapter }
  }
  return undefined
}

export function findTopic(id: string): { topic: GrammarTopic; chapter: Chapter } | undefined {
  for (const chapter of builtChapters) {
    const topic = chapter.grammar.find((t) => t.id === id)
    if (topic) return { topic, chapter }
  }
  return undefined
}

export function findDrill(id: string): { drill: Drill; chapter: Chapter } | undefined {
  for (const chapter of builtChapters) {
    const drill = chapter.drills.find((d) => d.id === id)
    if (drill) return { drill, chapter }
  }
  return undefined
}

/** Words and grammar rules both come back in review. */
export const canReview = (id: string): boolean => !!(findWord(id) ?? findDrill(id))
