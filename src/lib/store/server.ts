import { hc } from 'hono/client'
import type { Api } from '../../../server/app.ts'
import type { CardJson } from '../../../server/schemas.ts'
import { reviveCard, type Card } from '../review.ts'
import type { SaveStatus, Store } from './types.ts'

const { api } = hc<Api>('/')

const toJson = (card: Card): CardJson => ({
  ...card,
  due: card.due.toISOString(),
  last_review: card.last_review?.toISOString(),
})

/** Resolves to an error message, or undefined when it worked. */
export async function login(passcode: string): Promise<string | undefined> {
  const res = await api.login.$post({ json: { passcode } })
  if (res.ok) return undefined
  const told = (await res.json().catch(() => ({}))) as { error?: string }
  return told.error ?? 'Could not sign in. Try again.'
}
export async function logout(): Promise<void> {
  const res = await api.logout.$post()
  if (!res.ok) throw new Error('Could not sign out')
}

/** Progress kept on the server, for whoever is signed in. */
export function serverStore(retryMs = 4000): Store & { drop: () => void } {
  // Only the newest write per item matters, so a retry never overwrites something newer.
  const waiting = new Map<string, () => Promise<Response>>()
  let sending: Promise<boolean> | undefined
  let retry: ReturnType<typeof setTimeout> | undefined
  let refused = false
  let tell: (s: SaveStatus) => void = () => {}

  const sendAll = async (): Promise<boolean> => {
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
      clearTimeout(retry)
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

  return {
    kind: 'account',
    keeps: true,
    async load() {
      const res = await api.state.$get()
      if (res.status === 401) return undefined
      if (!res.ok) throw new Error('Could not load')
      const { cards, steps, flags } = await res.json()
      return { cards: Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, reviveCard(c)])), steps, flags }
    },
    saveCard: (wordId, card) =>
      send(`card/${wordId}`, () => api.cards[':wordId'].$put({ param: { wordId }, json: toJson(card) })),
    saveStep: (chapterId, stepId, { done, position }) =>
      send(`step/${chapterId}/${stepId}`, () =>
        api.chapters[':chapterId'].steps[':stepId'].$put({ param: { chapterId, stepId }, json: { done, position } }),
      ),
    addFlag: (flag) => send(`flag/${flag.id}`, () => api.flags.$post({ json: flag })),
    removeFlag: (id) => send(`flag/${id}`, () => api.flags[':id'].$delete({ param: { id } })),
    pending: () => waiting.size,
    flush,
    /** Forgets every change that is still waiting. */
    drop() {
      waiting.clear()
      refused = false
      clearTimeout(retry)
    },
    onStatus: (listener) => {
      tell = listener
    },
  }
}
