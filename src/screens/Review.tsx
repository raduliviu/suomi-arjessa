import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { findWord } from '../../content/chapters.ts'
import { useProgress } from '../lib/progress-context.ts'
import { recallFor } from '../lib/lesson.ts'
import { dueWords } from '../lib/progress.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Exercise } from './Exercise.tsx'

export function Review() {
  const { state, gradeWord } = useProgress()
  const [queue] = useState(() => dueWords(state, new Date()))
  const [i, setI] = useState(0)
  const found = findWord(queue[i] ?? '')
  if (!found)
    return (
      <StepFrame title="Review">
        <p>{queue.length ? 'All caught up. Hyvää työtä!' : 'Nothing to review right now.'}</p>
        <Link to="/words" className="button primary wide">
          Back to Words
        </Link>
      </StepFrame>
    )
  const { word, chapter } = found
  // Skips words that were reviewed somewhere else in the meantime.
  const next = () => {
    const due = dueWords(state, new Date())
    const k = queue.findIndex((id, j) => j > i && due.includes(id))
    setI(k < 0 ? queue.length : k)
  }
  return (
    <StepFrame title="Review" progress={{ at: i + 1, of: queue.length }}>
      <Exercise key={word.id} e={recallFor(word, chapter)} onResult={(r) => gradeWord(word.id, r)} onNext={next} />
    </StepFrame>
  )
}
