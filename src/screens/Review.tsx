import { useState } from 'react'
import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { recallFor } from '../lib/lesson.ts'
import { dueIds } from '../lib/review.ts'
import { Top } from './bits.tsx'
import { Exercise } from './Exercise.tsx'

export function Review() {
  const { state, gradeWord, go } = useApp()
  const [queue] = useState(() => dueIds(state.cards, new Date()).filter((id) => cafe.words.some((w) => w.id === id)))
  const [i, setI] = useState(0)
  const word = cafe.words.find((w) => w.id === queue[i])
  if (!word)
    return (
      <div className="page">
        <Top title="Review" />
        <p>{queue.length ? 'All caught up. Hyvää työtä!' : 'Nothing to review right now.'}</p>
        <button className="primary wide" onClick={() => go('home')}>
          Back to the café
        </button>
      </div>
    )
  return (
    <div className="page">
      <Top title="Review">
        <progress value={i} max={queue.length} aria-label={`Word ${i + 1} of ${queue.length}`} />
      </Top>
      <Exercise
        key={word.id}
        e={recallFor(word, cafe)}
        onResult={(r) => gradeWord(word.id, r)}
        onNext={() => setI(i + 1)}
      />
    </div>
  )
}
