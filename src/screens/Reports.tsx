import { useProgress } from '../lib/progress-context.ts'

export function Reports() {
  const { state, unflag } = useProgress()
  return (
    <div className="page">
      <h1>To check</h1>
      <p>Show this list to someone who speaks Finnish.</p>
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
