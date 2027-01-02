import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useProgress } from '../lib/progress-context.ts'
import { reviewFor } from '../lib/lesson.ts'
import { dueItems } from '../lib/progress.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Exercise } from './Exercise.tsx'

export function Review() {
  const { state, gradeWord } = useProgress()
  // Chosen once: answering changes the saved word, and the question must not change with it.
  const [queue] = useState(() => dueItems(state, new Date()).map((id) => reviewFor(id, state.cards[id]!)!))
  const [i, setI] = useState(0)
  const e = queue[i]
  if (!e)
    return (
      <StepFrame title="Review">
        <p>{queue.length ? 'All caught up. Hyvää työtä!' : 'Nothing to review right now.'}</p>
        <Link to="/words" className="button primary wide">
          Back to Words
        </Link>
      </StepFrame>
    )
  // Skips what was reviewed somewhere else in the meantime.
  const next = () => {
    const due = dueItems(state, new Date())
    const k = queue.findIndex((x, j) => j > i && due.includes(x.cardId))
    setI(k < 0 ? queue.length : k)
  }
  return (
    <StepFrame title="Review" progress={{ at: i + 1, of: queue.length }}>
      <Exercise key={e.id} e={e} onResult={(r) => gradeWord(e.cardId, r)} onNext={next} />
    </StepFrame>
  )
}
