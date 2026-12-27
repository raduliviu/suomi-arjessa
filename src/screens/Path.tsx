import { Link } from '@tanstack/react-router'
import { chapters, stages, type ChapterEntry } from '../../content/chapters.ts'
import { STEP_IDS } from '../../content/steps.ts'
import { doneCount } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import css from './Path.module.css'

export const Path = () => (
  <div className="page">
    <h1>Path</h1>
    {stages.map((stage) => {
      const own = chapters.filter((c) => c.stage === stage.number)
      return (
        <section key={stage.number} className={css.stage}>
          <h2>
            Stage {stage.number}: {stage.name}
          </h2>
          {own.some((c) => c.chapter) ? (
            <ol className={css.list}>
              {own.map((c) => (
                <li key={c.id}>
                  <Entry entry={c} />
                </li>
              ))}
            </ol>
          ) : (
            <p className="quiet">{own.length} chapters, coming later</p>
          )}
        </section>
      )
    })}
  </div>
)

function Entry({ entry }: { entry: ChapterEntry }) {
  const { state } = useProgress()
  const text = (
    <span>
      <b>
        {entry.number}. {entry.title}
      </b>
      <small>{entry.canDo}</small>
    </span>
  )
  if (!entry.chapter)
    return (
      <div className={css.coming}>
        {text}
        <small>Coming</small>
      </div>
    )
  return (
    <Link to="/chapters/$chapterId" params={{ chapterId: entry.id }} className={css.ready}>
      {text}
      <span className={css.count}>
        {doneCount(state, entry.id)} of {STEP_IDS.length}
      </span>
    </Link>
  )
}
