import { beforeEach, expect, test } from 'vite-plus/test'
import { openDb, type Db } from '../server/db.ts'
import { merge, type Progress } from '../server/merge.ts'
import type { CardJson } from '../server/schemas.ts'
import { grade } from '../src/lib/review.ts'

const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`
const card = (reviewed: number, reps = 1): CardJson => ({
  ...(JSON.parse(JSON.stringify(grade(undefined, 'correct', new Date(day(reviewed))))) as CardJson),
  reps,
})
const step = (done: boolean, position: number, on = 1) => ({ done, position, updatedAt: day(on) })
const cafe = (s: ReturnType<typeof step>): Progress => ({ cards: {}, steps: { cafe: { phrases: s } } })
const both = (a: Progress, b: Progress) => [merge(a, b), merge(b, a)]

test('a step done on either side is done', () => {
  for (const m of both(cafe(step(true, 0, 1)), cafe(step(false, 7, 2)))) expect(m).toEqual(cafe(step(true, 0, 2)))
})
test('otherwise the further place wins', () => {
  for (const m of both(cafe(step(false, 7, 1)), cafe(step(false, 3, 2)))) expect(m).toEqual(cafe(step(false, 7, 2)))
})
test('the side reviewed last wins a word', () => {
  const [old, recent] = [card(1, 9), card(5, 2)]
  for (const m of both({ cards: { kahvi: old }, steps: {} }, { cards: { kahvi: recent }, steps: {} }))
    expect(m.cards).toEqual({ kahvi: recent })
})
test('if reviewed at the same time, the one with more reviews wins', () => {
  for (const m of both({ cards: { kahvi: card(1, 2) }, steps: {} }, { cards: { kahvi: card(1, 3) }, steps: {} }))
    expect(m.cards.kahvi!.reps).toBe(3)
})
test('a word without a review date counts as oldest', () => {
  const { last_review: _, ...undated } = card(9, 9)
  for (const m of both({ cards: { kahvi: undated }, steps: {} }, { cards: { kahvi: card(1) }, steps: {} }))
    expect(m.cards.kahvi!.reps).toBe(1)
})
test('words and chapters on one side only are kept', () => {
  const a: Progress = { cards: { kahvi: card(1) }, steps: { cafe: { listen: step(true, 0) } } }
  const b: Progress = {
    cards: { tee: card(2) },
    steps: { cafe: { ear: step(true, 0) }, hello: { ear: step(true, 0) } },
  }
  const m = merge(a, b)
  expect(Object.keys(m.cards).sort()).toEqual(['kahvi', 'tee'])
  expect(Object.keys(m.steps.cafe!).sort()).toEqual(['ear', 'listen'])
  expect(m.steps.hello).toEqual(b.steps.hello)
})
test('merging twice changes nothing', () => {
  const a: Progress = { cards: { kahvi: card(1), tee: card(4) }, steps: cafe(step(false, 5)).steps }
  const b: Progress = { cards: { kahvi: card(3), tee: card(2) }, steps: cafe(step(false, 8)).steps }
  expect(merge(merge(a, b), b)).toEqual(merge(a, b))
})

let db: Db
const person = (id: string) =>
  db.raw.prepare('INSERT INTO user VALUES (?, ?, ?, 1, NULL, ?, ?)').run(id, '', `${id}@example.com`, day(1), day(1))
const progress = (id: string) => {
  const { cards, steps } = db.state(id)
  return { cards, steps }
}
beforeEach(() => {
  db = openDb(':memory:')
  person('ann')
  person('ben')
})
const some: Progress = { cards: { kahvi: card(1) }, steps: { cafe: { listen: step(true, 0) } } }

test('combining saves and returns the result, for one person only', () => {
  db.saveCard('ann', 'tee', card(2))
  const result = db.combine('ann', some)
  expect(Object.keys(result.cards).sort()).toEqual(['kahvi', 'tee'])
  expect(progress('ann')).toEqual(result)
  expect(progress('ben')).toEqual({ cards: {}, steps: {} })
})
test('combining succeeds as a whole or not at all', () => {
  db.saveCard('ann', 'tee', card(2))
  const before = progress('ann')
  const broken = { ...card(3), reps: 1n } as unknown as CardJson
  expect(() => db.combine('ann', { cards: { kahvi: card(1), pulla: broken }, steps: some.steps })).toThrow()
  expect(progress('ann')).toEqual(before)
})
test('the old shared progress is taken over once', () => {
  db.raw.prepare("INSERT INTO old_cards VALUES ('shared', 'kahvi', ?)").run(JSON.stringify(card(1)))
  db.raw.prepare("INSERT INTO old_steps VALUES ('shared', 'cafe', 'listen', 1, 0, ?)").run(day(1))
  db.saveCard('ann', 'tee', card(2))
  db.adoptOld('ann')
  expect(Object.keys(progress('ann').cards).sort()).toEqual(['kahvi', 'tee'])
  expect(progress('ann').steps).toEqual(some.steps)
  db.adoptOld('ben')
  expect(progress('ben')).toEqual({ cards: {}, steps: {} })
})
test("deleting a person removes every row of theirs and nobody else's", () => {
  for (const id of ['ann', 'ben']) {
    db.combine(id, some)
    const mail = `${id}@example.com`
    const add = (sql: string, ...values: string[]) => db.raw.prepare(sql).run(...values)
    add('INSERT INTO session VALUES (?, ?, ?, ?, ?, NULL, NULL, ?)', `s-${id}`, day(30), `t-${id}`, day(1), day(1), id)
    add('INSERT INTO verification VALUES (?, ?, ?, ?, ?, ?)', id, `sign-in-otp-${mail}`, 'x', day(30), day(1), day(1))
    add('INSERT INTO uses VALUES (?, 1)', `code:${mail}`)
  }
  db.deleteUser('ann')
  const tables = db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()
  const left = tables.map((t) => JSON.stringify(db.raw.prepare(`SELECT * FROM "${String(t.name)}"`).all())).join()
  expect(left).not.toContain('ann')
  expect(left.match(/ben@example\.com/g)).toHaveLength(3)
  expect(progress('ben')).toEqual(some)
})
test('nothing can be saved for someone who does not exist', () => {
  expect(() => db.saveCard('nobody', 'kahvi', card(1))).toThrow(/FOREIGN KEY/)
})
