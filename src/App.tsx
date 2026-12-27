import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, type AppApi, type Screen } from './lib/context.ts'
import { grade } from './lib/review.ts'
import { hush } from './lib/speech.ts'
import type { AppState, SaveStatus, Store } from './lib/store/types.ts'
import { Barista } from './screens/Barista.tsx'
import { Ear } from './screens/Ear.tsx'
import { Flags } from './screens/Flags.tsx'
import { Home } from './screens/Home.tsx'
import { ListenIn } from './screens/ListenIn.tsx'
import { Login } from './screens/Login.tsx'
import { Mission } from './screens/Mission.tsx'
import { Pattern } from './screens/Pattern.tsx'
import { Phrases } from './screens/Phrases.tsx'
import { Quick } from './screens/Quick.tsx'
import { Review } from './screens/Review.tsx'

export function App({ store, preview }: { store: Store; preview: boolean }) {
  const [state, setState] = useState<AppState>()
  const [phase, setPhase] = useState<'loading' | 'locked' | 'failed' | 'ready'>('loading')
  const [status, setStatus] = useState<SaveStatus>('ok')
  const [screen, setScreen] = useState<Screen>('home')
  const main = useRef<HTMLElement>(null)

  const load = useCallback(async () => {
    setPhase('loading')
    try {
      const s = await store.load()
      if (s) setState(s)
      setPhase(s ? 'ready' : 'locked')
    } catch {
      setPhase('failed')
    }
  }, [store])
  useEffect(() => {
    store.onStatus((s) => {
      setStatus(s)
      if (s === 'locked') setPhase('locked')
    })
    void load()
  }, [store, load])

  const signedIn = async () => {
    await store.flush()
    await load()
  }

  const api = useMemo<AppApi | null>(
    () =>
      state
        ? {
            state,
            go(next) {
              hush()
              setScreen(next)
              scrollTo(0, 0)
              requestAnimationFrame(() => main.current?.focus())
            },
            gradeWord(id, result) {
              const card = grade(state.cards[id], result, new Date())
              store.saveCard(id, card)
              setState((s) => ({ ...s!, cards: { ...s!.cards, [id]: card } }))
            },
            setStep(chapterId, stepId, step) {
              store.saveStep(chapterId, stepId, step)
              const saved = { ...step, updatedAt: new Date().toISOString() }
              setState((s) => ({
                ...s!,
                steps: { ...s!.steps, [chapterId]: { ...s!.steps[chapterId], [stepId]: saved } },
              }))
            },
            flag(text, note) {
              const flag = {
                id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
                text,
                note,
                createdAt: new Date().toISOString(),
              }
              store.addFlag(flag)
              setState((s) => ({ ...s!, flags: [...s!.flags, flag] }))
            },
            unflag(id) {
              store.removeFlag(id)
              setState((s) => ({ ...s!, flags: s!.flags.filter((f) => f.id !== id) }))
            },
          }
        : null,
    [state, store],
  )

  if (phase === 'locked') return <Login onDone={signedIn} />
  if (phase === 'failed')
    return (
      <main className="page">
        <h1>Can't reach your lessons</h1>
        <p>Check your connection, then try again.</p>
        <button className="primary" onClick={load}>
          Try again
        </button>
      </main>
    )
  if (phase === 'loading' || !api)
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    )

  const screens = {
    home: <Home preview={preview} />,
    listen: <ListenIn />,
    phrases: <Phrases />,
    pattern: <Pattern />,
    ear: <Ear />,
    roleplay: <Barista />,
    quick: <Quick />,
    mission: <Mission />,
    review: <Review />,
    flags: <Flags />,
  }
  return (
    <AppContext value={api}>
      {status === 'retrying' && (
        <p className="notice" role="status">
          Not saved yet. Keep going, I'll keep trying.
        </p>
      )}
      <main ref={main} tabIndex={-1}>
        {screens[screen]}
      </main>
    </AppContext>
  )
}
