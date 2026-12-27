import { useState } from 'react'
import { useProgress } from '../lib/progress-context.ts'

export function SignIn() {
  const { signIn } = useProgress()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  return (
    <div className="page">
      <h1>Hei!</h1>
      <form
        className="typebox"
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
