import type { Chapter, Exercise, Word } from '../../content/types.ts'

const bare = (s: string) => s.toLowerCase().replace(/[.,!?]/g, '')

/** Things staff say are recognised, phrases are built, single words are typed. */
export function recallFor(w: Word, chapter: Chapter): Exercise {
  const base = { id: `r-${w.id}`, wordId: w.id }
  if (w.receptive) {
    const options = chapter.words
      .filter((x) => x.receptive)
      .map((x) => x.en)
      .sort()
    return { ...base, kind: 'choose', say: w.fi, options, answer: w.en }
  }
  const answers = w.spoken ? [w.fi, w.spoken] : [w.fi]
  const parts = bare(w.fi).split(' ')
  if (parts.length === 1) return { ...base, kind: 'type', prompt: w.en, answers }
  const spare = ['kahvin', 'muuta', 'kortilla'].find((x) => !parts.includes(x))!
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
