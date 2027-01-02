import { expect, test } from 'vite-plus/test'
import { cafe } from '../content/cafe.ts'
import { builtChapters, canReview, findDrill } from '../content/chapters.ts'
import { checkAnswer } from '../src/lib/answer.ts'
import { patternFor, recallFor, reviewFor } from '../src/lib/lesson.ts'
import { dueItems } from '../src/lib/progress.ts'
import { grade } from '../src/lib/review.ts'

const now = new Date('2027-01-02T10:00:00Z')
const later = new Date('2027-01-04T10:00:00Z')
const card = grade(undefined, 'wrong', now)
const partitive = cafe.drills[0]!

test('a rule can be reviewed like a word, and its id is never also a word', () => {
  expect(canReview('kahvi')).toBe(true)
  expect(canReview(partitive.id)).toBe(true)
  expect(canReview('toString')).toBe(false)
  const ids = builtChapters.flatMap((c) => [...c.words.map((w) => w.id), ...c.drills.map((d) => d.id)])
  expect(new Set(ids).size).toBe(ids.length)
  expect(dueItems({ cards: { ghost: card, [partitive.id]: card, kahvi: card } }, later)).toEqual([
    partitive.id,
    'kahvi',
  ])
})
test('a rule comes back with another sentence each time, until all were used', () => {
  const seen = Array.from({ length: partitive.lesson.length + partitive.more.length }, (_, reps) =>
    JSON.stringify(reviewFor(partitive.id, { ...card, reps: reps + 1 })),
  )
  expect(new Set(seen).size).toBe(seen.length)
  expect(reviewFor(partitive.id, { ...card, reps: 1000 })).toMatchObject({ cardId: partitive.id })
  expect(reviewFor('kahvi', card)).toMatchObject({ kind: 'type', cardId: 'kahvi' })
  expect(reviewFor('ghost', card)).toBeUndefined()
})
test('the first review of a rule uses a sentence the lesson did not', () => {
  const e = reviewFor(partitive.id, { ...card, reps: 1 })
  expect(e).toMatchObject(partitive.more[0]!)
})
test('the pattern step is saved under its rules, and explains each later rule before trying it', () => {
  const items = patternFor(cafe)
  expect(items.map((x) => x.kind)).toEqual(['try', 'try', 'try', 'try'])
  const two = patternFor({ ...cafe, drills: [partitive, { ...partitive, id: 'rule-other', topicId: 'sounds' }] })
  expect(two.map((x) => x.kind)).toEqual([...Array(4).fill('try'), 'rule', ...Array(4).fill('try')])
  expect(two[4]).toMatchObject({ topic: { id: 'sounds' } })
  expect(two[5]).toMatchObject({ exercise: { cardId: 'rule-other' } })
})
test('tiles keep the capital of a name, but not of the first word', () => {
  const e = recallFor({ id: 'x', fi: 'Minä olen Alex.', en: "I'm Alex." }, { ...cafe, spareTiles: ['olet'] })
  expect(e).toMatchObject({ kind: 'build' })
  expect([...(e as { tiles: string[] }).tiles].sort()).toEqual(['Alex', 'minä', 'olen', 'olet'])
})
test('other right ways to say a phrase are accepted', () => {
  const ways: Record<string, string[]> = {
    minaolen: ['Olen Alex'],
    oletko: ['Oletko Anna'],
    kanadasta: ['Olen Kanadasta'],
    kiitoshyvaa: ['Hyvää kiitos entä sinulle'],
    enymmarra: ['En ymmärrä anteeksi'],
    huomenta: ['Hyvää huomenta'],
  }
  for (const [id, said] of Object.entries(ways)) {
    const e = reviewFor(id, card) as { answers: string[] }
    for (const s of said) expect(checkAnswer(s, e.answers), s).toBe('correct')
  }
  const all = builtChapters.flatMap((c) => c.drills.flatMap((d) => [...d.lesson, ...d.more]))
  const answersTo = (prompt: string) => all.find((p) => p.kind === 'build' && p.prompt === prompt)!.answers
  expect(checkAnswer('olen ruotsista', answersTo("I'm from Sweden."))).toBe('correct')
  expect(checkAnswer('oletko kanadasta', answersTo('Are you from Canada?'))).toBe('correct')
})
test('a tile never shows where a new sentence starts', () => {
  expect((reviewFor('kiitoshyvaa', card) as { tiles: string[] }).tiles).toContain('entä')
})
test.each(builtChapters.map((c) => [c.id, c] as const))('%s: every rule has a topic and possible answers', (_, c) => {
  for (const d of c.drills) {
    expect(c.grammar.map((t) => t.id)).toContain(d.topicId)
    expect(findDrill(d.id)).toEqual({ drill: d, chapter: c })
    for (const p of [...d.lesson, ...d.more]) {
      expect(checkAnswer(p.answers[0]!, p.answers)).toBe('correct')
      if (p.kind !== 'build') continue
      // Every accepted answer can be laid with the tiles, and there is at least one tile too many.
      for (const a of p.answers) {
        const left = p.tiles.map((t) => t.toLowerCase())
        for (const w of a
          .toLowerCase()
          .replace(/[.,!?]/g, '')
          .split(' ')) {
          expect(left, a).toContain(w)
          left.splice(left.indexOf(w), 1)
        }
        expect(left.length, a).toBeGreaterThan(0)
      }
    }
  }
})
