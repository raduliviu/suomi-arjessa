import { findDrill, findWord } from '../../content/chapters.ts'
import type { Chapter, Drill, Exercise, GrammarTopic, Word } from '../../content/types.ts'
import type { Card } from './review.ts'

// Capitals that start a sentence go. Names keep theirs.
const bare = (s: string) => s.replace(/(^|[.!?] )\p{L}/gu, (c) => c.toLowerCase()).replace(/[.,!?]/g, '')

/** Things others say are recognised, phrases are built, single words are typed. */
export function recallFor(w: Word, chapter: Chapter): Exercise {
  const base = { id: `r-${w.id}`, cardId: w.id }
  if (w.receptive) {
    const options = chapter.words
      .filter((x) => x.receptive)
      .map((x) => x.en)
      .sort()
    return { ...base, kind: 'choose', say: w.fi, options, answer: w.en }
  }
  const answers = [w.fi, ...(w.spoken ? [w.spoken] : []), ...(w.also ?? [])]
  const parts = bare(w.fi).split(' ')
  if (parts.length === 1) return { ...base, kind: 'type', prompt: w.en, answers }
  const spare = chapter.spareTiles.find((x) => !parts.includes(x))!
  return {
    ...base,
    kind: 'build',
    prompt: w.en,
    tiles: [...parts, spare].sort((a, b) => a.localeCompare(b, 'fi')),
    answers,
  }
}

export type LessonItem =
  | { kind: 'card'; group: string; word: Word }
  | { kind: 'recall'; group: string; exercise: Exercise }

export const lessonFor = (chapter: Chapter): LessonItem[] =>
  chapter.groups.flatMap(({ title, ids }) => {
    const words = ids.map((id) => chapter.words.find((w) => w.id === id)!)
    return [
      ...words.map((word) => ({ kind: 'card', group: title, word }) as const),
      ...words.map((w) => ({ kind: 'recall', group: title, exercise: recallFor(w, chapter) }) as const),
    ]
  })

const practice = (drill: Drill, k: number): Exercise => {
  const all = [...drill.lesson, ...drill.more]
  return { ...all[k]!, id: `${drill.id}-${k}`, cardId: drill.id }
}

export type PatternItem = { kind: 'rule'; topic: GrammarTopic } | { kind: 'try'; exercise: Exercise }

/** The pattern step after its first explanation. Each later rule is explained before it is tried. */
export const patternFor = (chapter: Chapter): PatternItem[] =>
  chapter.drills.flatMap((drill, i) => [
    ...(i > 0 ? [{ kind: 'rule', topic: chapter.grammar.find((t) => t.id === drill.topicId)! } as const] : []),
    ...drill.lesson.map((_, k) => ({ kind: 'try', exercise: practice(drill, k) }) as const),
  ])

/** What to ask when a saved word or rule is due. A rule usually starts with sentences its lesson didn't have. */
export function reviewFor(id: string, card: Card): Exercise | undefined {
  const word = findWord(id)
  if (word) return recallFor(word.word, word.chapter)
  const drill = findDrill(id)?.drill
  if (!drill) return undefined
  const count = drill.lesson.length + drill.more.length
  return practice(drill, (drill.lesson.length + Math.max(0, card.reps - 1)) % count)
}
