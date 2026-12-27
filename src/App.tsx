import { RouterProvider } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { endEverySession, endSession, enterCode, removeAccount } from './lib/auth.ts'
import { combineGuest } from './lib/combine.ts'
import { preview } from './lib/preview.ts'
import { ProgressContext, type Progress } from './lib/progress-context.ts'
import { furthest } from './lib/progress.ts'
import { grade } from './lib/review.ts'
import { KEY, guestStore } from './lib/store/guest.ts'
import { serverStore } from './lib/store/server.ts'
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
/** Counts changes to the account, to notice one made while its progress was being fetched. */
let changes = 0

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
  const [signedOut, setSignedOut] = useState(false)
  const [left, setLeft] = useState<Progress['left']>()

  /** The account, with this browser's guest progress moved into it if there is any. */
  const accountWithGuest = useCallback(async (): Promise<Session | undefined> => {
    const now = await accountSession()
    if (!now) return undefined
    const result = await combineGuest(guest, account.bring)
    setLeft(result === 'retry' || result === 'refused' ? result : undefined)
    return result === 'done' ? accountSession() : now
  }, [])

  const open = useCallback(async () => {
    setFailed(false)
    try {
      setSession((!preview && (await accountWithGuest())) || (await guestSession()))
    } catch {
      setFailed(true)
    }
  }, [accountWithGuest])

  /** Shows someone's progress, then lets the router check again who may be where. */
  const switchTo = useCallback(async (next: Session) => {
    flushSync(() => {
      setSession(next)
      setStatus(next.store === account && account.pending() > 0 ? 'retrying' : 'ok')
      setSignedOut(false)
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
        .then(() => setSignedOut(true))
        .then(() => router.navigate({ to: '/sign-in', search: { returnTo: from } }))
    })
    void open().then(fetchPages)
    const warn = (e: BeforeUnloadEvent) => {
      if (account.pending() > 0) e.preventDefault()
    }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [open, switchTo])

  const signedIn = session?.store === account
  // Another tab saved something. The browser tells every tab but that one.
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (e.key !== KEY && e.key !== null) return
      if (signedIn) {
        // A tab that still works as a guest. Its progress belongs in the account too.
        if (guest.copy()) setLeft('retry')
        return
      }
      setSession((s) => (s?.store === guest ? { store: guest, state: guest.current() } : s))
      // All of it went: cleared, or moved into an account by a tab where someone signed in.
      if (!guest.copy() && !preview)
        void accountSession()
          .then((next) => next && switchTo(next))
          .catch(() => {})
    }
    addEventListener('storage', changed)
    return () => removeEventListener('storage', changed)
  }, [signedIn, switchTo])

  // An account can change in another tab or on another device, so look again when someone comes back.
  useEffect(() => {
    if (!signedIn) return
    const refresh = async () => {
      if (document.visibilityState === 'hidden' || account.pending() > 0) return
      const before = changes
      const next = await accountSession().catch(() => undefined)
      if (next && before === changes) setSession((s) => (s?.store === account ? next : s))
    }
    const onReturn = () => void refresh()
    addEventListener('focus', onReturn)
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      removeEventListener('focus', onReturn)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [signedIn])

  // Keeps trying to move guest progress into the account.
  useEffect(() => {
    if (!signedIn || left !== 'retry') return
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    const again = async () => {
      const result = await combineGuest(guest, account.bring)
      if (stopped) return
      if (result === 'refused') {
        setLeft('refused')
        return
      }
      const before = changes
      // Loading would hide answers that are still on their way, so those go first.
      if (result !== 'retry' && account.pending() === 0) {
        const next = await accountSession().catch(() => undefined)
        if (!stopped && next && before === changes) {
          setSession((s) => (s?.store === account ? next : s))
          setLeft(undefined)
          return
        }
      }
      if (!stopped) timer = setTimeout(() => void again(), 4000)
    }
    timer = setTimeout(() => void again(), 1000)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [signedIn, left])

  const progress = useMemo<Progress | null>(() => {
    if (!session) return null
    const { store, state } = session
    // This tab may be behind what another one saved.
    const latest = () => (store === guest ? guest.current() : state)
    const update = (change: (s: AppState) => AppState) => {
      changes++
      setSession((s) => s && (s.store === store ? { store, state: change(s.state) } : s))
    }
    const setStep: Progress['setStep'] = (chapterId, stepId, step) => {
      store.saveStep(chapterId, stepId, step)
      const saved = { ...step, updatedAt: new Date().toISOString() }
      update((s) => ({ ...s, steps: { ...s.steps, [chapterId]: { ...s.steps[chapterId], [stepId]: saved } } }))
    }
    return {
      state,
      status,
      signedOut,
      left: store === account ? left : undefined,
      kind: store.kind,
      keeps: store.keeps,
      gradeWord(wordId, result) {
        const card = grade(latest().cards[wordId], result, new Date())
        store.saveCard(wordId, card)
        update((s) => ({ ...s, cards: { ...s.cards, [wordId]: card } }))
      },
      setStep,
      advance: (chapterId, stepId, step) =>
        setStep(chapterId, stepId, furthest(latest().steps[chapterId]?.[stepId], step)),
      async signIn(email, code) {
        const problem = await enterCode(email, code)
        if (problem) return problem
        try {
          // Loading first shows who signed in. The store drops what was waiting if it's someone else.
          let next = await accountSession()
          if (next && account.pending() > 0) await account.flush()
          if (next) next = await accountWithGuest()
          if (!next) return { text: 'Could not sign in. Try again.' }
          await switchTo(next)
          return undefined
        } catch {
          return { text: "Can't reach the server. Check your connection, then reload the page." }
        }
      },
      flush: () => store.flush(),
      async signOut(everywhere) {
        await (everywhere ? endEverySession() : endSession())
        account.drop()
        await switchTo(await guestSession())
      },
      async deleteAccount(code) {
        const problem = await removeAccount(code)
        if (problem) return problem
        account.drop()
        // What couldn't be moved into the account was this person's too.
        guest.clear()
        await switchTo(await guestSession())
        await router.navigate({ to: '/' })
        return undefined
      },
      clearGuest() {
        guest.clear()
        update(() => ({ cards: {}, steps: {} }))
      },
    }
  }, [session, status, signedOut, left, switchTo, accountWithGuest])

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
  return (
    <ProgressContext value={progress}>
      <RouterProvider router={router} context={{ signedIn, isOwner: !!progress.state.user?.isOwner }} />
    </ProgressContext>
  )
}
