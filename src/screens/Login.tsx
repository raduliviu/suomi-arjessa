import { useState } from 'react'
import type { Store } from '../lib/store.ts'

export function Login({ store, onDone }: { store: Store; onDone: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  return (
    <main className="page">
      <h1>Hei!</h1>
      <form
        className="typebox"
        onSubmit={async (e) => {
          e.preventDefault()
          const problem = await store.login(code).catch(() => "Can't reach the server. Check your connection.")
          if (problem) setError(problem)
          else onDone()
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
    </main>
  )
}
