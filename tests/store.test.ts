import { afterEach, expect, test, vi } from 'vite-plus/test'
import { grade } from '../src/lib/review.ts'
import { guestStore } from '../src/lib/store/guest.ts'
import { serverStore } from '../src/lib/store/server.ts'
import { memoryStorage as memory } from './memory-storage.ts'

const now = new Date('2026-12-27T10:00:00Z')
const card = grade(undefined, 'wrong', now)

const empty = { cards: {}, steps: {} }

test("a guest's progress comes back, with real dates", async () => {
  const storage = memory()
  const store = guestStore(storage, () => now)
  store.saveCard('kahvi', card)
  store.saveStep('cafe', 'phrases', { done: false, position: 4 })
  const again = await guestStore(storage).load()
  expect(again).toEqual({
    cards: { kahvi: card },
    steps: { cafe: { phrases: { done: false, position: 4, updatedAt: now.toISOString() } } },
  })
  expect(again!.cards.kahvi!.due).toBeInstanceOf(Date)
})
test("two tabs keep each other's work", async () => {
  const storage = memory()
  const [a, b] = [guestStore(storage), guestStore(storage)]
  await Promise.all([a.load(), b.load()])
  a.saveCard('kahvi', card)
  b.saveCard('tee', card)
  a.saveStep('cafe', 'listen', { done: true, position: 0 })
  b.saveStep('cafe', 'phrases', { done: false, position: 2 })
  const all = (await guestStore(storage).load())!
  expect(Object.keys(all.cards)).toEqual(['kahvi', 'tee'])
  expect(Object.keys(all.steps.cafe!)).toEqual(['listen', 'phrases'])
})
test('damaged or unknown saved data starts fresh', async () => {
  for (const saved of ['{oops', 'null', '[]', '{"version":99}', '{"version":1}', '{"version":1,"cards":3,"steps":{}}'])
    expect(await guestStore(memory({ 'suomi-guest': saved })).load(), saved).toEqual(empty)
})
test('one damaged word or step does not lose the rest', async () => {
  const saved = {
    version: 1,
    cards: { kahvi: card, tee: { due: 'never' }, pulla: null },
    steps: { cafe: { listen: { done: true, position: 0, updatedAt: now.toISOString() }, ear: 7 }, home: null },
  }
  const state = (await guestStore(memory({ 'suomi-guest': JSON.stringify(saved) })).load())!
  expect(Object.keys(state.cards)).toEqual(['kahvi'])
  expect(state.steps).toEqual({ cafe: { listen: saved.steps.cafe.listen } })
})
test('a step that is on hold keeps its progress', async () => {
  const ear = { done: true, position: 0, updatedAt: now.toISOString() }
  const storage = memory({ 'suomi-guest': JSON.stringify({ version: 1, cards: {}, steps: { cafe: { ear } } }) })
  const store = guestStore(storage)
  store.saveStep('cafe', 'quick', { done: true, position: 0 })
  expect((await store.load())!.steps.cafe).toMatchObject({ ear, quick: { done: true } })
})
test('blocked storage still works for this visit', async () => {
  const blocked = memory()
  blocked.setItem = () => {
    throw new Error('blocked')
  }
  for (const storage of [blocked, undefined]) {
    const store = guestStore(storage)
    expect(store.keeps).toBe(false)
    store.saveCard('kahvi', card)
    expect((await store.load())!.cards).toEqual({ kahvi: card })
  }
  expect(guestStore(memory()).keeps).toBe(true)
})
test('clear removes everything', async () => {
  const storage = memory()
  const store = guestStore(storage)
  store.saveCard('kahvi', card)
  store.clear()
  expect(await store.load()).toEqual(empty)
  expect(storage.length).toBe(0)
})

afterEach(() => vi.unstubAllGlobals())
const answers = (...list: (number | Error)[]) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => {
    const next = list.shift() ?? 204
    if (next instanceof Error) throw next
    return new Response(null, { status: next })
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('the server store resends after a failure and pending falls to 0', async () => {
  const fetch = answers(new Error('offline'))
  const store = serverStore(5)
  const status = vi.fn()
  store.onStatus(status)
  store.saveStep('cafe', 'phrases', { done: false, position: 1 })
  expect(store.pending()).toBe(1)
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  expect(status.mock.calls.flat()).toEqual(['retrying', 'ok'])
  expect(fetch.mock.calls.map(([url]) => url)).toEqual(Array(2).fill('/api/chapters/cafe/steps/phrases'))
})
test('only the newest write of a step is resent, per chapter', async () => {
  const fetch = answers(new Error('offline'))
  const store = serverStore(5)
  for (const position of [1, 2, 3]) store.saveStep('cafe', 'phrases', { done: false, position })
  store.saveStep('hello', 'phrases', { done: false, position: 9 })
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  const sent = fetch.mock.calls.slice(1).map(([url, init]) => [url, JSON.parse(init.body as string).position])
  expect(sent).toEqual([
    ['/api/chapters/cafe/steps/phrases', 3],
    ['/api/chapters/hello/steps/phrases', 9],
  ])
})
test('a 401 reports locked and keeps the change waiting', async () => {
  answers(401)
  const store = serverStore(5)
  const status = vi.fn()
  store.onStatus(status)
  store.saveCard('kahvi', card)
  expect(await store.flush()).toBe(false)
  expect(status.mock.calls.flat()).toContain('locked')
  expect(store.pending()).toBe(1)
  expect(await store.flush()).toBe(true)
  expect(store.pending()).toBe(0)
})

test('once a session has ended, an earlier retry does not report it again', async () => {
  const fetch = answers(503, 401, 401, 401)
  const store = serverStore(300)
  const status = vi.fn()
  store.onStatus(status)
  store.saveStep('cafe', 'phrases', { done: false, position: 1 })
  await vi.waitFor(() => expect(status).toHaveBeenLastCalledWith('retrying'))
  store.saveStep('cafe', 'phrases', { done: false, position: 2 })
  await vi.waitFor(() => expect(status).toHaveBeenLastCalledWith('locked'))
  await new Promise((r) => setTimeout(r, 400))
  expect(status.mock.calls.flat()).toEqual(['retrying', 'locked'])
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(store.pending()).toBe(1)
})
test('a refused change is reported and not resent, and the rest still goes', async () => {
  const fetch = answers(403)
  const store = serverStore(5)
  const status = vi.fn()
  store.onStatus(status)
  store.saveStep('cafe', 'listen', { done: true, position: 0 })
  store.saveStep('cafe', 'ear', { done: true, position: 0 })
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  await vi.waitFor(() => expect(status.mock.calls.flat()).toEqual(['refused']))
  expect(fetch).toHaveBeenCalledTimes(2)
  store.saveStep('cafe', 'quick', { done: true, position: 0 })
  await vi.waitFor(() => expect(status.mock.calls.flat()).toEqual(['refused', 'ok']))
})
test.each([408, 429])('a %i is tried again', async (code) => {
  const fetch = answers(code)
  const store = serverStore(5)
  store.saveStep('cafe', 'listen', { done: true, position: 0 })
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  expect(fetch).toHaveBeenCalledTimes(2)
})
test('impossible numbers in saved progress are left out', async () => {
  const bad = {
    a: { ...card, stability: 0 },
    b: { ...card, difficulty: 0 },
    c: { ...card, reps: -1 },
    d: { ...card, state: 9 },
    e: { ...card, last_review: undefined },
    f: { ...card, last_review: 'never' },
    g: { ...card, learning_steps: 'x' },
  }
  const at = now.toISOString()
  const steps = { cafe: { phrases: { done: false, position: -3, updatedAt: at } } }
  const saved = JSON.stringify({ version: 1, cards: { ...bad, kahvi: card }, steps })
  const state = (await guestStore(memory({ 'suomi-guest': saved })).load())!
  expect(Object.keys(state.cards)).toEqual(['kahvi'])
  expect(state.steps.cafe).toEqual({})
})

test('a change keeps the id of the person who made it, also when it is sent later', async () => {
  const ids: (string | null)[] = []
  let status = 503
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    ids.push(new Headers(init.headers).get('x-user-id'))
    return new Response(null, { status })
  })
  const store = serverStore(5)
  store.become('ann')
  store.saveCard('kahvi', card)
  await vi.waitFor(() => expect(ids.length).toBeGreaterThan(0))
  status = 204
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  store.saveCard('tee', card)
  store.become('ben')
  store.saveCard('pulla', card)
  await vi.waitFor(() => expect(store.pending()).toBe(0))
  expect(ids.slice(0, -1).every((id) => id === 'ann')).toBe(true)
  expect(ids.at(-1)).toBe('ben')
})
