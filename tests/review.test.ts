import { expect, test } from 'vite-plus/test'
import { dueIds, grade, reviveCard } from '../src/lib/review.ts'

const now = new Date('2026-12-26T10:00:00Z')
test('a missed word comes back sooner than a known one', () => {
  expect(+grade(undefined, 'wrong', now).due).toBeLessThan(+grade(undefined, 'correct', now).due)
})
test('repeated right answers lengthen the gap', () => {
  let card = grade(undefined, 'correct', now)
  const gaps: number[] = []
  for (let i = 0; i < 4; i++) {
    const at = card.due
    card = grade(card, 'correct', at)
    gaps.push(+card.due - +at)
  }
  expect(gaps[3]).toBeGreaterThan(gaps[1]!)
  expect(gaps[1]).toBeGreaterThan(gaps[0]!)
})
test('cards survive being saved as JSON', () => {
  const card = grade(undefined, 'wrong', now)
  expect(reviveCard(JSON.parse(JSON.stringify(card)))).toEqual(card)
})
test('dueIds lists only what is due, oldest first', () => {
  const a = grade(undefined, 'wrong', now)
  const b = grade(undefined, 'correct', now)
  expect(dueIds({ b, a }, now)).toEqual([])
  expect(dueIds({ b, a }, new Date(+now + 864e5 * 30))).toEqual(['a', 'b'])
})
