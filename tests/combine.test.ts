import { beforeEach, expect, test, vi } from 'vite-plus/test'
import { combineGuest } from '../src/lib/combine.ts'
import { grade } from '../src/lib/review.ts'
import { guestStore } from '../src/lib/store/guest.ts'
import { memoryStorage } from './memory-storage.ts'

const card = grade(undefined, 'correct', new Date('2026-12-27T10:00:00Z'))
let storage: Storage
let guest: ReturnType<typeof guestStore>
beforeEach(() => {
  storage = memoryStorage()
  guest = guestStore(storage)
})

test("the browser's copy goes only after the server confirms", async () => {
  guest.saveCard('kahvi', card)
  for (const answer of ['retry', 'refused'] as const) {
    expect(await combineGuest(guest, async () => answer)).toBe(answer)
    expect((await guest.load())!.cards).toEqual({ kahvi: card })
  }
  const send = vi.fn(async () => 'ok' as const)
  expect(await combineGuest(guest, send)).toBe('done')
  expect(send).toHaveBeenCalledWith({ cards: { kahvi: card }, steps: {} })
  expect(await guest.load()).toEqual({ cards: {}, steps: {} })
  expect(storage.length).toBe(0)
})
test('work added while it was being sent is kept and sent next', async () => {
  guest.saveCard('kahvi', card)
  const otherTab = guestStore(storage)
  const sent: string[][] = []
  const result = await combineGuest(guest, async ({ cards }) => {
    if (sent.push(Object.keys(cards)) === 1) otherTab.saveCard('tee', card)
    return 'ok'
  })
  expect(result).toBe('done')
  expect(sent).toEqual([['kahvi'], ['kahvi', 'tee']])
  expect(await guest.load()).toEqual({ cards: {}, steps: {} })
})
test('with nothing to bring, nothing is sent', async () => {
  const send = vi.fn(async () => 'ok' as const)
  expect(await combineGuest(guest, send)).toBe('nothing')
  expect(send).not.toHaveBeenCalled()
})
test('progress of a browser that keeps nothing is brought along too', async () => {
  guest = guestStore(undefined)
  guest.saveCard('kahvi', card)
  const send = vi.fn(async () => 'ok' as const)
  expect(await combineGuest(guest, send)).toBe('done')
  expect(send).toHaveBeenCalledWith({ cards: { kahvi: card }, steps: {} })
  expect(await guest.load()).toEqual({ cards: {}, steps: {} })
})
