import { RouterProvider } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { preview } from './lib/preview.ts'
import { ProgressContext, type Progress } from './lib/progress-context.ts'
import { grade } from './lib/review.ts'
import { guestStore } from './lib/store/guest.ts'
import { login, logout, serverStore } from './lib/store/server.ts'
import type { AppState, SaveStatus, Store } from './lib/store/types.ts'
import { fetchPages, router } from './router.tsx'

/** Even looking at localStorage can throw, when the browser blocks it. */
function browserStorage() {
  try {
    return localStorage
  } catch {
    return undefined
  }
}
const guest = guestStore(browserStorage())
const account = serverStore()

/** Whose progress is on screen. */
interface Session {
  store: Store
  state: AppState
}
const guestSession = async (): Promise<Session> => ({ store: guest, state: (await guest.load())! })
const accountSession = async (): Promise<Session | undefined> => {
  const state = await account.load()
  return state && { store: account, state }
}

export function App() {
  const [session, setSession] = useState<Session>()
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('ok')

  const open = useCallback(async () => {
    setFailed(false)
    try {
      setSession((!preview && (await accountSession())) || (await guestSession()))
    } catch {
      setFailed(true)
    }
  }, [])

  /** Shows someone's progress, then lets the router check again who may be where. */
  const switchTo = useCallback(async (next: Session) => {
    flushSync(() => {
      setSession(next)
      setStatus('ok')
    })
    await router.invalidate()
  }, [])

  useEffect(() => {
    account.onStatus((s) => {
      setStatus(s)
      if (s !== 'locked') return
      // The session ended. Changes keep waiting in the account's store until someone signs in again.
      const from = router.state.location.pathname
      void guestSession()
        .then(switchTo)
        .then(() => router.navigate({ to: '/sign-in', search: { returnTo: from } }))
    })
    void open().then(fetchPages)
    const warn = (e: BeforeUnloadEvent) => {
      if (account.pending() > 0) e.preventDefault()
    }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [open, switchTo])

  const progress = useMemo<Progress | null>(() => {
    if (!session) return null
    const { store, state } = session
    const update = (change: (s: AppState) => AppState) =>
      setSession((s) => s && (s.store === store ? { store, state: change(s.state) } : s))
    return {
      state,
      status,
      kind: store.kind,
      keeps: store.keeps,
      gradeWord(wordId, result) {
        const card = grade(state.cards[wordId], result, new Date())
        store.saveCard(wordId, card)
        update((s) => ({ ...s, cards: { ...s.cards, [wordId]: card } }))
      },
      setStep(chapterId, stepId, step) {
        store.saveStep(chapterId, stepId, step)
        const saved = { ...step, updatedAt: new Date().toISOString() }
        update((s) => ({ ...s, steps: { ...s.steps, [chapterId]: { ...s.steps[chapterId], [stepId]: saved } } }))
      },
      flag(text, note) {
        const flag = {
          page: router.state.location.pathname,
          id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
          text,
          note,
          createdAt: new Date().toISOString(),
        }
        store.addFlag(flag)
        update((s) => ({ ...s, flags: [...s.flags, flag] }))
      },
      unflag(id) {
        store.removeFlag(id)
        update((s) => ({ ...s, flags: s.flags.filter((f) => f.id !== id) }))
      },
      async signIn(passcode) {
        const problem = await login(passcode)
        if (problem) return problem
        await account.flush()
        const next = await accountSession()
        if (!next) return 'Could not sign in. Try again.'
        await switchTo(next)
        return undefined
      },
      flush: () => store.flush(),
      async signOut() {
        await logout()
        account.drop()
        await switchTo(await guestSession())
      },
      clearGuest() {
        guest.clear()
        update(() => ({ cards: {}, steps: {}, flags: [] }))
      },
    }
  }, [session, status, switchTo])

  if (failed)
    return (
      <main className="page">
        <h1>Can't reach your lessons</h1>
        <p>Check your connection, then try again.</p>
        <button className="primary" onClick={open}>
          Try again
        </button>
      </main>
    )
  if (!progress)
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    )
  const signedIn = progress.kind === 'account'
  return (
    <ProgressContext value={progress}>
      <RouterProvider router={router} context={{ signedIn, isOwner: signedIn }} />
    </ProgressContext>
  )
}
