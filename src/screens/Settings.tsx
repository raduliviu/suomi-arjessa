import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Ask } from '../components/Ask.tsx'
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
        {isOwner && <p>Use "This looks wrong" in a lesson whenever you're unsure.</p>}
        {isOwner && <ReportsLink />}
      </section>
    </div>
  )
}

const ReportsLink = () => (
  <Link to="/reports" className="button">
    Finnish to check ({useProgress().state.flags.length})
  </Link>
)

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
            Sign in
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
  const { flush, signOut } = useProgress()
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const leave = async () => {
    setBusy(true)
    setError('')
    // On success this part of the page is gone.
    await signOut().catch(() => {
      setError("Can't reach the server, so you're still signed in. Check your connection and try again.")
      setBusy(false)
    })
  }
  const saveAndLeave = async () => {
    setBusy(true)
    if (await flush()) return leave()
    setBusy(false)
    setAsking(true)
  }
  return (
    <section>
      <h2>Your account</h2>
      <button disabled={busy} onClick={() => void saveAndLeave()}>
        Sign out
      </button>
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
          onNo={() => setAsking(false)}
          onYes={() => {
            setAsking(false)
            void leave()
          }}
        >
          Your latest answers aren't saved yet. If you sign out now, they'll be lost.
        </Ask>
      )}
    </section>
  )
}
