import { expect, test } from 'vite-plus/test'
import { cafe, counting } from '../content/cafe.ts'
import { builtChapters, chapters, findChapter, findTopic, findWord, stages } from '../content/chapters.ts'
import { checkAnswer } from '../src/lib/answer.ts'
import { lessonFor, recallFor } from '../src/lib/lesson.ts'

const each = builtChapters.map((c) => [c.id, c] as const)
test.each(each)('%s: groups and quick round use real words', (_, c) => {
  const ids = c.words.map((w) => w.id)
  for (const id of [...c.groups.flatMap((g) => g.ids), ...c.quick]) expect(ids).toContain(id)
})
test.each(each)('%s: the quick round only uses phrases already taught', (_, c) => {
  const taught = c.groups.flatMap((g) => g.ids)
  for (const id of c.quick) expect(taught).toContain(id)
  // Two meanings that are the same could not be told apart.
  const quick = c.quick.map((id) => c.words.find((w) => w.id === id)!.en)
  expect(new Set(quick).size).toBe(quick.length)
})
test.each(each)('%s: every choice includes its answer', (_, c) => {
  for (const q of [c.conversation.gist, c.conversation.detail, c.noticing.ask]) expect(q.options).toContain(q.answer)
})
test('gap answers agree with the counting examples', () => {
  for (const e of cafe.drills.flatMap((d) => [...d.lesson, ...d.more])) {
    if (e.kind !== 'gap') continue
    const c = counting.find((x) => x.base === e.base)!
    expect(e.answers).toEqual([e.before === 'yksi' ? c.base : c.base + c.ending])
  }
})
test.each(each)('%s: every word can be recalled correctly', (_, c) => {
  for (const w of c.words) {
    const e = recallFor(w, c)
    if (e.kind === 'choose') {
      expect(e.options).toContain(w.en)
      expect(new Set(e.options).size).toBe(e.options.length)
    } else if (e.kind === 'build') {
      const words = w.fi.replace(/[.,!?]/g, '').split(' ')
      expect(e.tiles).toHaveLength(words.length + 1)
      for (const t of words) expect(e.tiles.map((x) => x.toLowerCase())).toContain(t.toLowerCase())
      expect(checkAnswer(words.join(' '), e.answers)).toBe('correct')
    } else if (e.kind === 'type') expect(checkAnswer(w.fi, e.answers)).toBe('correct')
  }
})
test('a group is shown first, then recalled', () => {
  const l = lessonFor(cafe)
  expect(l.slice(0, 8).map((x) => x.kind)).toEqual([
    'card',
    'card',
    'card',
    'card',
    'recall',
    'recall',
    'recall',
    'recall',
  ])
  expect(l).toHaveLength(32)
})
test('there are 12 chapters in three stages, in order', () => {
  expect(chapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  expect(new Set(chapters.map((c) => c.id)).size).toBe(12)
  expect(stages.map((s) => chapters.filter((c) => c.stage === s.number).length)).toEqual([4, 4, 4])
  for (const c of chapters) if (c.chapter) expect(c.chapter.id).toBe(c.id)
})
test('word ids are unique across all chapters', () => {
  const ids = builtChapters.flatMap((c) => c.words.map((w) => w.id))
  expect(new Set(ids).size).toBe(ids.length)
})
test('chapters and words are found by id, and only real ones', () => {
  expect(findChapter('cafe')).toBe(cafe)
  expect(findChapter('family')).toBeUndefined()
  expect(findWord('kahvi')).toEqual({ word: cafe.words[0], chapter: cafe })
  expect(findWord('toString')).toBeUndefined()
})
test('grammar topics have unique ids and can be found', () => {
  const topics = builtChapters.flatMap((c) => c.grammar)
  expect(new Set(topics.map((t) => t.id)).size).toBe(topics.length)
  expect(findTopic('partitive')).toEqual({ topic: cafe.grammar[0], chapter: cafe })
  expect(findTopic('toString')).toBeUndefined()
})
test('the grammar page agrees with the exercises about every ending', () => {
  const shown = cafe.grammar.flatMap((t) => t.rules.flatMap((r) => r.examples))
  for (const c of counting)
    for (const e of shown.filter((x) => x.fi.endsWith(c.base) && x.fi.startsWith('kaksi ')))
      expect(e.ending).toBe(c.ending)
})
