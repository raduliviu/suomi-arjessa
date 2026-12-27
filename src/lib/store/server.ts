import { hc } from 'hono/client'
import type { Api } from '../../../server/app.ts'
import type { CardJson } from '../../../server/schemas.ts'
import type { GuestProgress, Sent } from '../combine.ts'
import { reviveCard, type Card } from '../review.ts'
import type { SaveStatus, Store } from './types.ts'

const { api } = hc<Api>('/')

const toJson = (card: Card): CardJson => ({
  ...card,
  due: card.due.toISOString(),
  last_review: card.last_review?.toISOString(),
})

/** Progress kept on the server, for whoever is signed in. */
export function serverStore(retryMs = 4000): Store & {
  become: (userId: string) => void
  drop: () => void
  bring: (userId: string, progress: GuestProgress) => Promise<Sent>
} {
  // Only the newest write per item matters, so a retry never overwrites something newer.
  const waiting = new Map<string, () => Promise<Response>>()
  /** Whose progress is on screen, so whose changes these are. */
  let owner: string | undefined
  let sending: Promise<boolean> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let refused = false
  let tell: (s: SaveStatus) => void = () => {}

  const sendAll = async (): Promise<boolean> => {
    // This is that retry, or comes before it.
    clearTimeout(retry)
    try {
      for (let next; (next = waiting.entries().next().value);) {
        const [key, request] = next
        const res = await request()
        if (res.status === 401) {
          tell('locked')
          return false
        }
        // 408 and 429 mean "not now". Any other 4xx would be refused again.
        if (res.status >= 500 || res.status === 408 || res.status === 429) throw new Error(String(res.status))
        if (!res.ok) refused = true
        if (waiting.get(key) === request) waiting.delete(key)
      }
      tell(refused ? 'refused' : 'ok')
      refused = false
      return true
    } catch {
      tell('retrying')
      retry = setTimeout(flush, retryMs)
      return false
    }
  }
  const flush = (): Promise<boolean> =>
    (sending ??= sendAll().finally(() => {
      sending = undefined
    }))
  const send = (key: string, request: () => Promise<Response>) => {
    waiting.set(key, request)
    void flush()
  }

  const drop = () => {
    waiting.clear()
    refused = false
    clearTimeout(retry)
  }
  /**
   * Goes with every change, so the server can refuse it if someone else has signed in since.
   * Made when the change is made, not when it is sent: by then someone else may be on screen.
   */
  const from = (userId = owner ?? '') => ({ headers: { 'x-user-id': userId } })

  return {
    kind: 'account',
    keeps: true,
    async load() {
      const res = await api.state.$get()
      if (res.status === 401) return undefined
      if (!res.ok) throw new Error('Could not load')
      const { user, cards, steps } = await res.json()
      return {
        user,
        cards: Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, reviveCard(c)])),
        steps,
      }
    },
    /** Call this when someone's progress goes on screen. */
    become(userId) {
      // What waits from someone else can never be saved now.
      if (owner !== userId) drop()
      owner = userId
    },
    saveCard(wordId, card) {
      const person = from()
      send(`card/${wordId}`, () => api.cards[':wordId'].$put({ param: { wordId }, json: toJson(card) }, person))
    },
    saveStep(chapterId, stepId, { done, position }) {
      const person = from()
      send(`step/${chapterId}/${stepId}`, () =>
        api.chapters[':chapterId'].steps[':stepId'].$put(
          { param: { chapterId, stepId }, json: { done, position } },
          person,
        ),
      )
    },
    /** Adds a guest's progress to the account. */
    async bring(userId, { cards, steps }) {
      try {
        const json = { cards: Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, toJson(c)])), steps }
        const status: number = (await api.progress.$post({ json }, from(userId))).status
        if (status < 300) return 'ok'
        return status === 400 || status === 413 ? 'refused' : 'retry'
      } catch {
        return 'retry'
      }
    },
    pending: () => waiting.size,
    flush,
    /** Forgets every change that is still waiting. */
    drop,
    onStatus: (listener) => {
      tell = listener
    },
  }
}
