import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { removeReport } from '../lib/reports.ts'
import css from './Reports.module.css'

const route = getRouteApi('/_menu/reports')
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export function Reports() {
  const reports = route.useLoaderData()
  const router = useRouter()
  const [failed, setFailed] = useState(false)
  const remove = async (id: string) => {
    setFailed(false)
    if (await removeReport(id)) await router.invalidate()
    else setFailed(true)
  }
  return (
    <div className="page">
      <h1 className={css.title}>Finnish to check</h1>
      <p>Show this list to someone who speaks Finnish.</p>
      {failed && (
        <p role="alert" className="error">
          That couldn't be removed. Try again.
        </p>
      )}
      {reports.length === 0 ? (
        <p>Nothing here yet. Anyone can tap "This looks wrong" under Finnish they're unsure about.</p>
      ) : (
        <ul className={css.list}>
          {reports.map((r) => (
            <li key={r.id}>
              <div>
                <b lang="fi">{r.text}</b>
                {r.note && <p>{r.note}</p>}
                <small>
                  {day(r.createdAt)}
                  {r.page && (
                    <>
                      {' · '}
                      <Link to={r.page}>{r.page}</Link>
                    </>
                  )}
                </small>
              </div>
              <button onClick={() => void remove(r.id)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
