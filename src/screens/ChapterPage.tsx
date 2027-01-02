import { Link } from '@tanstack/react-router'
import { chapters } from '../../content/chapters.ts'
import { STEP_IDS } from '../../content/steps.ts'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { Hero } from '../components/Hero.tsx'
import { CheckIcon } from '../components/icons.tsx'
import { placeIn } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import css from './ChapterPage.module.css'

export function ChapterPage({ chapter }: { chapter: Chapter }) {
  const { state } = useProgress()
  const saved = state.steps[chapter.id]
  const { Scene } = partsOf(chapter.id)
  const next = STEP_IDS.find((id) => !saved?.[id]?.done)
  return (
    <>
      <Hero scene={<Scene />}>
        <p className={css.where}>
          <Link to="/path">Path</Link> / Chapter {chapters.find((c) => c.id === chapter.id)!.number}
        </p>
        <h1 lang="fi">{chapter.titleFi}</h1>
        <p>{chapter.title}</p>
      </Hero>
      <div className={`page ${css.columns}`}>
        <ol className={css.steps}>
          {STEP_IDS.map((id, i) => {
            const done = saved?.[id]?.done
            const place = placeIn(state, chapter, id)
            return (
              <li key={id}>
                <Link
                  to="/chapters/$chapterId/$stepId"
                  params={{ chapterId: chapter.id, stepId: id }}
                  className={id === next ? css.next : ''}
                >
                  <span>
                    <b>
                      <span aria-hidden="true">{i + 1}. </span>
                      {chapter.steps[id].name}
                    </b>
                    <small>{place ? `Continue at ${place.at} of ${place.of}` : chapter.steps[id].about}</small>
                  </span>
                  <span className={css.state}>
                    {done && <CheckIcon />}
                    {done ? 'Done' : id === next ? (place ? 'Continue' : 'Start') : ''}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
        <div>
          <h2>By the end you can</h2>
          <p>{chapter.outcome}</p>
          <h2 className={css.more}>Your mission</h2>
          <p>{chapter.mission.task}</p>
          <h2 className={css.more}>Grammar to look up</h2>
          <ul className={css.topics}>
            {chapter.grammar.map((t) => (
              <li key={t.id}>
                <Link to="/grammar/$topicId" params={{ topicId: t.id }}>
                  {t.title}
                </Link>
              </li>
            ))}
          </ul>
          <p className="quiet">The Finnish here has not yet been checked by a Finnish speaker.</p>
        </div>
      </div>
    </>
  )
}
