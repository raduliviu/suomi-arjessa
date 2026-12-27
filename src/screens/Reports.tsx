import { Link } from '@tanstack/react-router'
import { useProgress } from '../lib/progress-context.ts'
import css from './Reports.module.css'

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export function Reports() {
  const { state, unflag } = useProgress()
  return (
    <div className="page">
      <h1 className={css.title}>Finnish to check</h1>
      <p>Show this list to someone who speaks Finnish.</p>
      {state.flags.length === 0 ? (
        <p>Nothing here yet. Tap "This looks wrong" under any Finnish you're unsure about.</p>
      ) : (
        <ul className={css.list}>
          {state.flags.map((f) => (
            <li key={f.id}>
              <div>
                <b lang="fi">{f.text}</b>
                {f.note && <p>{f.note}</p>}
                <small>
                  {day(f.createdAt)}
                  {f.page && (
                    <>
                      {' · '}
                      <Link to={f.page}>{f.page}</Link>
                    </>
                  )}
                </small>
              </div>
              <button onClick={() => unflag(f.id)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
