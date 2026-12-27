import { hc } from 'hono/client'
import type { StepId } from '../../content/steps.ts'
import type { Api } from '../../server/app.ts'
import type { CardJson } from '../../server/schemas.ts'
import { reviveCard, type Card } from './review.ts'

export interface StepState {
  done: boolean
  position: number
}
export interface Flag {
  id: string
  text: string
  note: string
  createdAt: string
}
export interface AppState {
  cards: Record<string, Card>
  steps: Partial<Record<StepId, StepState>>
  flags: Flag[]
}

export type SaveStatus = 'ok' | 'retrying' | 'locked'
export interface Store {
  /** undefined means a passcode is needed. */
  load: () => Promise<AppState | undefined>
  /** Resolves to an error message, or undefined when it worked. */
  login: (passcode: string) => Promise<string | undefined>
  saveCard: (id: string, card: Card) => void
  saveStep: (id: StepId, step: StepState) => void
  addFlag: (flag: Flag) => void
  removeFlag: (id: string) => void
  onStatus: (listener: (s: SaveStatus) => void) => void
}

const reviveAll = (cards: Record<string, Parameters<typeof reviveCard>[0]>) =>
  Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, reviveCard(c)]))

const toJson = (card: Card): CardJson => ({
  ...card,
  due: card.due.toISOString(),
  last_review: card.last_review?.toISOString(),
})

export function serverStore(retryMs = 4000): Store {
  const api = hc<Api>('/').api
  // The only chapter so far.
  const chapterId = 'cafe'
  // Only the newest write per item matters, so a retry never overwrites something newer.
  const waiting = new Map<string, () => Promise<Response>>()
  let busy = false
  let tell: (s: SaveStatus) => void = () => {}

  const flush = async () => {
    if (busy) return
    busy = true
    try {
      for (let next; (next = waiting.entries().next().value);) {
        const [key, request] = next
        const res = await request()
        if (res.status === 401) return tell('locked')
        if (res.status >= 500) throw new Error(String(res.status))
        if (waiting.get(key) === request) waiting.delete(key)
      }
      tell('ok')
    } catch {
      tell('retrying')
      setTimeout(flush, retryMs)
    } finally {
      busy = false
    }
  }
  const send = (key: string, request: () => Promise<Response>) => {
    waiting.set(key, request)
    void flush()
  }
  return {
    async load() {
      const res = await api.state.$get()
      if (res.status === 401) return undefined
      if (!res.ok) throw new Error('Could not load')
      const { cards, steps, flags } = await res.json()
      return { cards: reviveAll(cards), steps: steps[chapterId] ?? {}, flags }
    },
    async login(passcode) {
      const res = await api.login.$post({ json: { passcode } })
      if (res.ok) {
        await flush()
        return undefined
      }
      const told = (await res.json().catch(() => ({}))) as { error?: string }
      return told.error ?? 'Could not log in. Try again.'
    },
    saveCard: (wordId, card) =>
      send(`card/${wordId}`, () => api.cards[':wordId'].$put({ param: { wordId }, json: toJson(card) })),
    saveStep: (stepId, { done, position }) =>
      send(`step/${stepId}`, () =>
        api.chapters[':chapterId'].steps[':stepId'].$put({ param: { chapterId, stepId }, json: { done, position } }),
      ),
    addFlag: (flag) => send(`flag/${flag.id}`, () => api.flags.$post({ json: flag })),
    removeFlag: (id) => send(`flag/${id}`, () => api.flags[':id'].$delete({ param: { id } })),
    onStatus: (listener) => {
      tell = listener
    },
  }
}

/** For the preview: progress stays in this browser. */
export function browserStore(): Store {
  const KEY = 'finnish-preview'
  let state: AppState = { cards: {}, steps: {}, flags: [] }
  try {
    state = { ...state, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    /* storage may be blocked */
  }
  const keep = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* same */
    }
  }
  return {
    load: async () => {
      const copy = structuredClone(state)
      return { ...copy, cards: reviveAll(copy.cards) }
    },
    login: async () => undefined,
    saveCard: (id, card) => {
      state.cards[id] = card
      keep()
    },
    saveStep: (id, step) => {
      state.steps[id] = step
      keep()
    },
    addFlag: (flag) => {
      state.flags.push(flag)
      keep()
    },
    removeFlag: (id) => {
      state.flags = state.flags.filter((f) => f.id !== id)
      keep()
    },
    onStatus: () => {},
  }
}
