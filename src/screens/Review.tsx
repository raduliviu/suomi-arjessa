import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { findWord } from '../../content/chapters.ts'
import { useProgress } from '../lib/progress-context.ts'
import { recallFor } from '../lib/lesson.ts'
import { dueWords } from '../lib/progress.ts'
import { Top } from './bits.tsx'
import { Exercise } from './Exercise.tsx'

export function Review() {
  const { state, gradeWord } = useProgress()
  const [queue] = useState(() => dueWords(state, new Date()))
  const [i, setI] = useState(0)
  const found = findWord(queue[i] ?? '')
  if (!found)
    return (
      <div className="page">
        <Top title="Review" />
        <p>{queue.length ? 'All caught up. Hyvää työtä!' : 'Nothing to review right now.'}</p>
        <Link to="/words" className="button primary wide">
          Back to Words
        </Link>
      </div>
    )
  const { word, chapter } = found
  return (
    <div className="page">
      <Top title="Review">
        <progress value={i} max={queue.length} aria-label={`Word ${i + 1} of ${queue.length}`} />
      </Top>
      <Exercise
        key={word.id}
        e={recallFor(word, chapter)}
        onResult={(r) => gradeWord(word.id, r)}
        onNext={() => setI(i + 1)}
      />
    </div>
  )
}
