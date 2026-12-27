import { Link } from '@tanstack/react-router'
import { preview } from '../lib/preview.ts'
import { useProgress } from '../lib/progress-context.ts'
import { VoiceMenu } from './bits.tsx'

export function Settings() {
  const { kind, signOut, state } = useProgress()
  return (
    <div className="page">
      <h1>Settings</h1>
      <VoiceMenu />
      {kind === 'account' && (
        <>
          <p>
            <Link to="/reports">Finnish to check ({state.flags.length})</Link>
          </p>
          <button onClick={() => void signOut()}>Sign out</button>
        </>
      )}
      {kind === 'guest' && !preview && (
        <Link to="/sign-in" search={{ returnTo: '/settings' }}>
          Sign in
        </Link>
      )}
    </div>
  )
}
