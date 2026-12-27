import { useApp } from '../lib/context.ts'
import { Top } from './bits.tsx'

export function Flags() {
  const { state, unflag } = useApp()
  return (
    <div className="page">
      <Top title="To check">
        <p>Show this list to someone who speaks Finnish.</p>
      </Top>
      {state.flags.length === 0 ? (
        <p>Nothing here yet. Tap "This looks wrong" under any Finnish you're unsure about.</p>
      ) : (
        <ul className="words">
          {state.flags.map((f) => (
            <li key={f.id}>
              <div>
                <b lang="fi">{f.text}</b>
                {f.note && <span>{f.note}</span>}
              </div>
              <button className="link" onClick={() => unflag(f.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
