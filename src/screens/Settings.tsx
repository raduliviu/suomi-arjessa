import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Ask } from '../components/Ask.tsx'
import { CodeField } from '../components/CodeField.tsx'
import { sendCode } from '../lib/auth.ts'
import { preview } from '../lib/preview.ts'
import { hasProgress } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import { VoiceMenu } from './bits.tsx'
import css from './Settings.module.css'

export function Settings() {
  const { kind, state } = useProgress()
  const isOwner = state.user?.isOwner
  return (
    <div className={`page ${css.settings}`}>
      <h1>Settings</h1>
      <VoiceMenu />
      {kind === 'account' ? <Account /> : <Guest />}
      <section>
        <h2>About the Finnish</h2>
        <p>The Finnish here has not yet been checked by a Finnish speaker.</p>
        {!preview && <p>Use "This looks wrong" in a lesson whenever you're unsure.</p>}
        {isOwner && (
          <Link to="/reports" className="button">
            Finnish to check
          </Link>
        )}
      </section>
      {state.user && <Delete email={state.user.email} />}
    </div>
  )
}

function Guest() {
  const { state, keeps, clearGuest } = useProgress()
  const [asking, setAsking] = useState(false)
  const [cleared, setCleared] = useState(false)
  return (
    <section>
      <h2>Your progress</h2>
      <p>{keeps ? "It's only in this browser, and may be cleared." : "This browser can't keep your progress."}</p>
      <div className={css.buttons}>
        {!preview && (
          <Link to="/sign-in" search={{ returnTo: '/settings' }} className="button">
            {hasProgress(state) ? 'Save with email' : 'Sign in'}
          </Link>
        )}
        {hasProgress(state) && <button onClick={() => setAsking(true)}>Clear progress on this device</button>}
      </div>
      <p role="status">{cleared && 'Cleared.'}</p>
      {asking && (
        <Ask
          title="Clear your progress?"
          no="Keep it"
          yes="Clear it"
          onNo={() => setAsking(false)}
          onYes={() => {
            clearGuest()
            setAsking(false)
            setCleared(true)
          }}
        >
          Finished steps and practised words on this device will be gone. This can't be undone.
        </Ask>
      )}
    </section>
  )
}

function Account() {
  const { state, flush, signOut } = useProgress()
  const [busy, setBusy] = useState(false)
  /** Which way of signing out is waiting for an answer. */
  const [asking, setAsking] = useState<'here' | 'everywhere'>()
  const [error, setError] = useState('')
  const leave = async (from: 'here' | 'everywhere') => {
    setBusy(true)
    setError('')
    // On success this part of the page is gone.
    await signOut(from === 'everywhere').catch(() => {
      setError("Can't reach the server, so you're still signed in. Check your connection and try again.")
      setBusy(false)
    })
  }
  const saveAndLeave = async (from: 'here' | 'everywhere') => {
    setBusy(true)
    if (await flush()) return leave(from)
    setBusy(false)
    setAsking(from)
  }
  return (
    <>
      <section>
        <h2>Your account</h2>
        <p className={css.email}>{state.user?.email}</p>
        <div className={css.buttons}>
          <button disabled={busy} onClick={() => void saveAndLeave('here')}>
            Sign out
          </button>
          <button disabled={busy} onClick={() => void saveAndLeave('everywhere')}>
            Sign out everywhere
          </button>
          <a className="button" href="/api/account/export" download>
            Download my data
          </a>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {asking && (
          <Ask
            title="Sign out without saving?"
            no="Stay signed in"
            yes="Sign out anyway"
            onNo={() => setAsking(undefined)}
            onYes={() => {
              setAsking(undefined)
              void leave(asking)
            }}
          >
            Your latest answers aren't saved yet. If you sign out now, they'll be lost.
          </Ask>
        )}
      </section>
    </>
  )
}

function Delete({ email }: { email: string }) {
  const { deleteAccount } = useProgress()
  const box = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState<'closed' | 'open' | 'sent'>('closed')
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState('')
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (stage === 'sent') box.current?.focus()
  }, [stage])
  const close = () => {
    setStage('closed')
    setCode('')
    setProblem('')
  }
  const send = async () => {
    setBusy(true)
    setProblem('')
    const found = await sendCode(email)
    setBusy(false)
    // Asked again too soon: the code already sent still works, so there's a box to type it in.
    if (found && (found.wait === undefined || stage === 'sent')) return setProblem(found.text)
    setCode('')
    setStage('sent')
  }
  const remove = async () => {
    setAsking(false)
    setBusy(true)
    setProblem('')
    // On success this page is gone.
    const found = await deleteAccount(code)
    setBusy(false)
    if (found) setProblem(found.text)
  }
  return (
    <section>
      <h2>Delete your account</h2>
      {stage === 'closed' && <button onClick={() => setStage('open')}>Delete my account</button>}
      {stage === 'open' && (
        <>
          <p>To be sure it's you, we'll email a code to {email}.</p>
          {problem && (
            <p role="alert" className="error">
              {problem}
            </p>
          )}
          <div className={css.buttons}>
            <button className="primary" autoFocus disabled={busy} onClick={() => void send()}>
              Email me a code
            </button>
            <button onClick={close}>Cancel</button>
          </div>
        </>
      )}
      {stage === 'sent' && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setAsking(true)
          }}
        >
          <p>We sent a code to {email}. It works for 5 minutes.</p>
          <CodeField ref={box} value={code} onChange={setCode} problem={problem} />
          <div className={css.buttons}>
            <button className="primary" disabled={code.length < 6 || busy}>
              Continue
            </button>
            <button type="button" disabled={busy} onClick={() => void send()}>
              Send a new code
            </button>
            <button type="button" onClick={close}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {asking && (
        <Ask
          title="Delete your account?"
          no="Keep it"
          yes="Delete it"
          onNo={() => setAsking(false)}
          onYes={() => void remove()}
        >
          Your email, finished steps and practised words will be gone. This can't be undone.
        </Ask>
      )}
    </section>
  )
}
