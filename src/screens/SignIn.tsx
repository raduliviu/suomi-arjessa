import { useState } from 'react'
import field from '../components/Field.module.css'
import { useProgress } from '../lib/progress-context.ts'
import css from './SignIn.module.css'

export function SignIn() {
  const { signIn, signedOut } = useProgress()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  return (
    <div className="page">
      <h1 className={css.title}>Hei!</h1>
      {signedOut && <p role="status">You've been signed out. Sign in again to save your latest answers.</p>}
      <form
        className={field.field}
        onSubmit={async (e) => {
          e.preventDefault()
          const problem = await signIn(code).catch(() => "Can't reach the server. Check your connection.")
          if (problem) setError(problem)
        }}
      >
        <label htmlFor="passcode">Your passcode</label>
        <input
          id="passcode"
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="current-password"
          autoFocus
        />
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary" disabled={!code}>
          Open
        </button>
      </form>
    </div>
  )
}
