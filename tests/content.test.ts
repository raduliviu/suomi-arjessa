import { expect, test } from 'vite-plus/test'
import { cafe } from '../content/cafe.ts'
import { checkAnswer } from '../src/lib/answer.ts'
import { lessonFor, recallFor } from '../src/lib/lesson.ts'

const byId = new Map(cafe.words.map((w) => [w.id, w]))
test('word ids are unique, and groups and quick round use real words', () => {
  expect(byId.size).toBe(cafe.words.length)
  for (const id of [...cafe.groups.flatMap((g) => g.ids), ...cafe.quick, ...cafe.gaps.map((g) => g.wordId)])
    expect(byId.has(id), id).toBe(true)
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
  for (const e of cafe.gaps) {
    if (e.kind !== 'gap') continue
    const c = cafe.counting.find((x) => x.base === e.base)!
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
