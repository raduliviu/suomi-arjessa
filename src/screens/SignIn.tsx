import { useEffect, useRef, useState } from 'react'
import { CodeField } from '../components/CodeField.tsx'
import field from '../components/Field.module.css'
import { useProgress } from '../lib/progress-context.ts'
import { sendCode } from '../lib/auth.ts'
import css from './SignIn.module.css'

/** How long before another code can be asked for. The server counts as well. */
const WAIT = 60

export function SignIn() {
  const [email, setEmail] = useState('')
  /** Seconds until another code can be asked for. Undefined before the first. */
  const [wait, setWait] = useState<number>()
  return wait !== undefined ? (
    <Code email={email.trim()} wait={wait} onBack={() => setWait(undefined)} />
  ) : (
    <Email email={email} onChange={setEmail} onSent={setWait} />
  )
}

function Email({
  email,
  onChange,
  onSent,
}: {
  email: string
  onChange: (email: string) => void
  onSent: (wait: number) => void
}) {
  const { signedOut } = useProgress()
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div className="page">
      <h1 className={css.title}>Sign in</h1>
      {signedOut && (
        <p role="status">
          {signedOut === 'saving'
            ? "You've been signed out. Sign in again to save your latest answers."
            : 'You were already signed out here. Sign in again, then sign out everywhere from Settings.'}
        </p>
      )}
      <p>We'll email you a six-digit code. New here? This creates your account.</p>
      <form
        className={field.field}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setProblem('')
          const found = await sendCode(email.trim())
          setBusy(false)
          // Asked again too soon, perhaps after a reload: the code already sent still works.
          if (found && found.wait === undefined) setProblem(found.text)
          else onSent(found?.wait ?? WAIT)
        }}
      >
        <label htmlFor="email">Your email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="email"
          aria-describedby={problem ? 'email-problem' : undefined}
          aria-invalid={!!problem}
          autoFocus
        />
        {problem && (
          <p id="email-problem" role="alert" className="error">
            {problem}
          </p>
        )}
        <button className="primary" disabled={!email.trim() || busy}>
          Email me a code
        </button>
      </form>
    </div>
  )
}

function Code({ email, wait, onBack }: { email: string; wait: number; onBack: () => void }) {
  const { signIn } = useProgress()
  const box = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [resent, setResent] = useState(false)
  const [until, setUntil] = useState(() => Date.now() + wait * 1000)
  const [now, setNow] = useState(() => Date.now())
  const left = Math.ceil((until - now) / 1000)
  useEffect(() => box.current?.focus(), [])
  useEffect(() => {
    if (left <= 0) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [left])
  const again = async () => {
    setBusy(true)
    setProblem('')
    setResent(false)
    const found = await sendCode(email)
    setBusy(false)
    if (found) return setProblem(found.text)
    setCode('')
    setResent(true)
    setNow(Date.now())
    setUntil(Date.now() + WAIT * 1000)
    box.current?.focus()
  }
  return (
    <div className="page">
      <h1 className={css.title}>Check your email</h1>
      <p className={css.sent}>We sent a code to {email}. It works for 5 minutes.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setProblem('')
          setResent(false)
          // When it works, the router leads away from this page.
          const found = await signIn(email, code)
          setBusy(false)
          if (found) setProblem(found.text)
        }}
      >
        <CodeField ref={box} value={code} onChange={setCode} problem={problem} />
        <button className="primary" disabled={code.length < 6 || busy}>
          Sign in
        </button>
      </form>
      <p role="status">{resent && 'A new code is on its way.'}</p>
      <div className={css.other}>
        <button disabled={left > 0 || busy} onClick={() => void again()}>
          {left > 0 ? `Send a new code in ${left} s` : 'Send a new code'}
        </button>
        <button onClick={onBack}>Use another email</button>
      </div>
    </div>
  )
}
