import type { StepId } from '../../content/types.ts'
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

const revive = (s: AppState): AppState => ({
  ...s,
  cards: Object.fromEntries(Object.entries(s.cards).map(([id, c]) => [id, reviveCard(c)])),
})

export function serverStore(retryMs = 4000): Store {
  // Only the newest write per item matters, so a retry never overwrites something newer.
  const waiting = new Map<string, RequestInit & { url: string }>()
  let busy = false
  let tell: (s: SaveStatus) => void = () => {}

  const flush = async () => {
    if (busy) return
    busy = true
    try {
      for (let next; (next = waiting.entries().next().value);) {
        const [key, { url, ...init }] = next
        const res = await fetch(url, init)
        if (res.status === 401) return tell('locked')
        if (res.status >= 500) throw new Error(String(res.status))
        if (waiting.get(key) === next[1]) waiting.delete(key)
      }
      tell('ok')
    } catch {
      tell('retrying')
      setTimeout(flush, retryMs)
    } finally {
      busy = false
    }
  }
  const send = (key: string, method: string, url: string, body?: unknown) => {
    waiting.set(key, {
      url,
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? null : JSON.stringify(body),
    })
    void flush()
  }
  return {
    async load() {
      const res = await fetch('/api/state')
      if (res.status === 401) return undefined
      if (!res.ok) throw new Error('Could not load')
      return revive(await res.json())
    },
    async login(passcode) {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ passcode }),
      })
      if (res.ok) {
        await flush()
        return undefined
      }
      return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'Could not log in. Try again.'
    },
    saveCard: (id, card) => send(`card/${id}`, 'PUT', `/api/cards/${id}`, card),
    saveStep: (id, step) => send(`step/${id}`, 'PUT', `/api/steps/${id}`, step),
    addFlag: (flag) => send(`flag/${flag.id}`, 'POST', '/api/flags', flag),
    removeFlag: (id) => send(`flag/${id}`, 'DELETE', `/api/flags/${id}`),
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
    load: async () => revive(structuredClone(state)),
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
