import { expect, test } from 'vitest'
import { cafe } from '../content/cafe.ts'

test('ids are unique', () => {
  for (const list of [cafe.words, cafe.exercises]) {
    const ids = list.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  }
})
test('every exercise points to a real word and can be answered', () => {
  const words = new Set(cafe.words.map((w) => w.id))
  for (const e of cafe.exercises) {
    expect(words.has(e.wordId), e.id).toBe(true)
    if (e.kind === 'listen') expect(e.options).toContain(e.answer)
    if (e.kind === 'gap' || e.kind === 'type') expect(e.answers.length).toBeGreaterThan(0)
  }
})
test('gap answers agree with the counting examples', () => {
  for (const e of cafe.exercises) {
    if (e.kind !== 'gap' || e.before === 'yksi') continue
    const c = cafe.counting.find((x) => x.base === e.base)!
    expect(e.answers).toEqual([c.base + c.ending])
  }
})
