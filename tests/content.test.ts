import { expect, test } from 'vite-plus/test'
import { cafe, counting } from '../content/cafe.ts'
import { builtChapters, chapters, findChapter, findTopic, findWord, stages } from '../content/chapters.ts'
import { checkAnswer } from '../src/lib/answer.ts'
import { lessonFor, recallFor } from '../src/lib/lesson.ts'

const byId = new Map(cafe.words.map((w) => [w.id, w]))
test('word ids are unique, and groups and quick round use real words', () => {
  expect(byId.size).toBe(cafe.words.length)
  for (const id of [...cafe.groups.flatMap((g) => g.ids), ...cafe.quick]) expect(byId.has(id), id).toBe(true)
})
test('the quick round only uses phrases already taught', () => {
  const taught = cafe.groups.flatMap((g) => g.ids)
  for (const id of cafe.quick) expect(taught).toContain(id)
})
test('every choice includes its answer', () => {
  for (const c of [cafe.conversation.gist, cafe.conversation.detail, cafe.noticing.ask])
    expect(c.options).toContain(c.answer)
})
test('gap answers agree with the counting examples', () => {
  for (const e of cafe.drills.flatMap((d) => [...d.lesson, ...d.more])) {
    if (e.kind !== 'gap') continue
    const c = counting.find((x) => x.base === e.base)!
    expect(e.answers).toEqual([e.before === 'yksi' ? c.base : c.base + c.ending])
  }
})
test('every word can be recalled correctly', () => {
  for (const w of cafe.words) {
    const e = recallFor(w, cafe)
    if (e.kind === 'choose') {
      expect(e.options).toContain(w.en)
      expect(new Set(e.options).size).toBe(e.options.length)
    } else if (e.kind === 'build') {
      for (const t of w.fi
        .toLowerCase()
        .replace(/[.,!?]/g, '')
        .split(' '))
        expect(e.tiles).toContain(t)
      expect(e.tiles.join(' ')).not.toBe(w.fi)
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
  expect(findChapter('hello')).toBeUndefined()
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
