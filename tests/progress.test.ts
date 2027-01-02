import { expect, test } from 'vite-plus/test'
import { cafe } from '../content/cafe.ts'
import { hello } from '../content/hello.ts'
import { STEP_IDS, type StepId } from '../content/steps.ts'
import {
  doneCount,
  dueItems,
  furthest,
  hasProgress,
  nextStep,
  placeIn,
  practised,
  reviewMinutes,
} from '../src/lib/progress.ts'
import { grade } from '../src/lib/review.ts'
import type { AppState } from '../src/lib/store/types.ts'

const now = new Date('2026-12-27T10:00:00Z')
const later = new Date('2026-12-28T10:00:00Z')
const card = grade(undefined, 'wrong', now)
const state = (part: Partial<AppState> = {}): AppState => ({ cards: {}, steps: {}, ...part })
const done = (ids: readonly StepId[], day = 1) =>
  Object.fromEntries(ids.map((id) => [id, { done: true, position: 0, updatedAt: `2026-12-0${day}T10:00:00.000Z` }]))
const first = { ...cafe, id: 'first' }
const second = { ...cafe, id: 'second' }
const both = [first, second]

test('nobody has started', () => {
  expect(nextStep(state())).toEqual({ chapter: hello, stepId: 'listen' })
  expect(hasProgress(state())).toBe(false)
  expect(hasProgress(state({ cards: { kahvi: card } }))).toBe(true)
  expect(hasProgress(state({ steps: { cafe: done(['listen']) } }))).toBe(true)
})
test('continues the chapter used last', () => {
  const steps = { first: done(['listen'], 1), second: done(['listen'], 2) }
  expect(nextStep(state({ steps }), both)).toEqual({ chapter: second, stepId: 'phrases' })
})
test('a finished chapter hands over to the earliest unfinished one', () => {
  expect(nextStep(state({ steps: { second: done(STEP_IDS, 3) } }), both)).toEqual({ chapter: first, stepId: 'listen' })
  expect(nextStep(state({ steps: { first: done(STEP_IDS), second: done(STEP_IDS) } }), both)).toBeUndefined()
})
test('steps done out of order', () => {
  expect(nextStep(state({ steps: { cafe: done(['listen', 'quick']) } }))!.stepId).toBe('phrases')
  expect(doneCount(state({ steps: { cafe: done(['listen', 'quick']) } }), 'cafe')).toBe(2)
  expect(doneCount(state(), 'cafe')).toBe(0)
})
test('the ear step is on hold: it is not offered, counted or missed', () => {
  const ear = { ear: { done: true, position: 0, updatedAt: '2026-12-01T10:00:00.000Z' } }
  expect(STEP_IDS).not.toContain('ear')
  expect(nextStep(state({ steps: { cafe: done(STEP_IDS) } }), [cafe])).toBeUndefined()
  expect(doneCount(state({ steps: { cafe: ear } }), 'cafe')).toBe(0)
})
test('words that no longer exist are never due', () => {
  expect(dueItems(state({ cards: { ghost: card, kahvi: card } }), later)).toEqual(['kahvi'])
  expect(dueItems(state({ cards: { kahvi: card } }), now)).toEqual([])
})
test('practised lists only answered words, in chapter order', () => {
  const found = practised(state({ cards: { maito: card, ghost: card, kahvi: card } }))
  expect(found.map((f) => [f.chapter.id, f.words.map((w) => w.id)])).toEqual([['cafe', ['kahvi', 'maito']]])
  expect(practised(state())).toEqual([])
})
test('review time is a rough guess, never zero', () => {
  expect([1, 3, 4, 6].map(reviewMinutes)).toEqual([1, 1, 2, 2])
})
test('the place in a step, where one is kept', () => {
  const at = (position: number, isDone = false) =>
    state({ steps: { cafe: { phrases: { done: isDone, position, updatedAt: '' } } } })
  expect(placeIn(at(8), cafe, 'phrases')).toEqual({ at: 9, of: 32 })
  expect(placeIn(at(0), cafe, 'phrases')).toBeUndefined()
  expect(placeIn(at(8, true), cafe, 'phrases')).toBeUndefined()
  expect(placeIn(state(), cafe, 'listen')).toBeUndefined()
  const pattern = state({ steps: { cafe: { pattern: { done: false, position: 3, updatedAt: '' } } } })
  expect(placeIn(pattern, cafe, 'pattern')).toEqual({ at: 3, of: 4 })
})

test('progress in a step only goes forward', () => {
  const saved = (done: boolean, position: number) => ({ done, position, updatedAt: '' })
  expect(furthest(undefined, { done: false, position: 1 })).toEqual({ done: false, position: 1 })
  expect(furthest(saved(false, 5), { done: false, position: 1 })).toEqual({ done: false, position: 5 })
  expect(furthest(saved(false, 5), { done: false, position: 6 })).toEqual({ done: false, position: 6 })
  expect(furthest(saved(true, 0), { done: false, position: 3 })).toEqual({ done: true, position: 0 })
  expect(furthest(saved(false, 5), { done: true, position: 0 })).toEqual({ done: true, position: 0 })
})
