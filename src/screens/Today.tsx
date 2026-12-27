import { Link } from '@tanstack/react-router'
import { builtChapters } from '../../content/chapters.ts'
import { Card } from '../components/Card.tsx'
import { ArrowIcon, SettingsIcon } from '../components/icons.tsx'
import { preview } from '../lib/preview.ts'
import { dueWords, hasProgress, nextStep, placeIn } from '../lib/progress.ts'
import { useProgress } from '../lib/progress-context.ts'
import css from './Today.module.css'

export function Today() {
  const { state, kind, keeps } = useProgress()
  const due = dueWords(state, new Date()).length
  return (
    <div className="page">
      <div className={css.top}>
        <h1>Today</h1>
        <Link to="/settings" className={css.settings}>
          <SettingsIcon />
          <span className="unseen">Settings</span>
        </Link>
      </div>
      <Next />
      {due > 0 && (
        <Link to="/words/review" className={css.review}>
          <span>
            <b>
              Review {due} {due === 1 ? 'word' : 'words'}
            </b>
            <small>Ready when you are</small>
          </span>
          <ArrowIcon />
        </Link>
      )}
      {kind === 'guest' && hasProgress(state) && (
        <Card tone="soft">
          <h2>Keep your progress</h2>
          <p className="quiet">
            {keeps
              ? `It's only in this browser for now, and may be cleared.${preview ? '' : ' Add your email to save it.'}`
              : "This browser can't keep your progress. It will be gone when you close the page."}
          </p>
          {!preview && (
            <Link to="/sign-in" className={`button ${css.save}`}>
              Save with email
            </Link>
          )}
        </Card>
      )}
    </div>
  )
}

/** The one thing to do now. */
function Next() {
  const { state } = useProgress()
  const next = nextStep(state)
  const chapter = next?.chapter ?? builtChapters.at(-1)!
  const stepId = next?.stepId ?? 'roleplay'
  const place = placeIn(state, chapter, stepId)
  return (
    <Card tone="main">
      <p>{next ? chapter.title : "You've finished everything here so far. Hyvää työtä!"}</p>
      <h2>{chapter.steps[stepId].name}</h2>
      <p>{place ? `Continue at ${place.at} of ${place.of}` : chapter.steps[stepId].about}</p>
      {place && <progress value={place.at - 1} max={place.of} aria-hidden="true" />}
      <Link to="/chapters/$chapterId/$stepId" params={{ chapterId: chapter.id, stepId }} className="button pink wide">
        {!next ? 'Do it again' : place ? 'Continue' : 'Start'}
      </Link>
    </Card>
  )
}
