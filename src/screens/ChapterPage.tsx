import { Link } from '@tanstack/react-router'
import { STEP_IDS } from '../../content/steps.ts'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { lessonFor } from '../lib/lesson.ts'
import { useProgress } from '../lib/progress-context.ts'

export function ChapterPage({ chapter }: { chapter: Chapter }) {
  const saved = useProgress().state.steps[chapter.id]
  const { Scene } = partsOf(chapter.id)
  const next = STEP_IDS.find((id) => !saved?.[id]?.done)
  const position = saved?.phrases?.position ?? 0
  return (
    <>
      <div className="hero">
        <div>
          <h1 lang="fi">{chapter.titleFi}</h1>
          <p>{chapter.title}</p>
        </div>
        <Scene />
      </div>
      <div className="page">
        <ol className="steps">
          {STEP_IDS.map((id) => {
            const done = saved?.[id]?.done
            const resume = id === 'phrases' && position > 0 && !done
            return (
              <li key={id}>
                <Link
                  to="/chapters/$chapterId/$stepId"
                  params={{ chapterId: chapter.id, stepId: id }}
                  className={id === next ? 'next' : ''}
                >
                  <span>
                    <b>{chapter.steps[id].name}</b>
                    <small>
                      {resume ? `Continue at ${position + 1} of ${lessonFor(chapter).length}` : chapter.steps[id].about}
                    </small>
                  </span>
                  <span className="state">{done ? 'Done' : id === next ? (resume ? 'Continue' : 'Start') : ''}</span>
                </Link>
              </li>
            )
          })}
        </ol>
      </div>
    </>
  )
}
