import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { useProgress } from '../lib/progress-context.ts'
import { Choose, NextStep, Top } from './bits.tsx'
import { Exercise } from './Exercise.tsx'

export function Pattern({ chapter }: { chapter: Chapter }) {
  const { state, gradeWord } = useProgress()
  const { PatternPractice } = partsOf(chapter.id)
  const [seen, setSeen] = useState(false)
  const [i, setI] = useState(-1)
  const gap = chapter.gaps[i]
  if (i >= chapter.gaps.length)
    return (
      <div className="page">
        <Top chapter={chapter} title="That's the pattern" />
        <p>
          You don't need to get it right every time. People will understand <i lang="fi">kaksi kahvi</i>, and the ending
          will settle in as you hear it again and again.
        </p>
        <NextStep chapter={chapter} from="pattern" />
      </div>
    )
  if (gap)
    return (
      <div className="page">
        <Top chapter={chapter} title="Try it">
          <progress value={i} max={chapter.gaps.length} aria-label={`${i + 1} of ${chapter.gaps.length}`} />
        </Top>
        <Exercise
          key={gap.id}
          e={gap}
          onNext={() => setI(i + 1)}
          onResult={(r) => {
            if (r !== 'correct' || !state.cards[gap.wordId]) gradeWord(gap.wordId, r)
          }}
        />
      </div>
    )
  return (
    <div className="page">
      <Top chapter={chapter} title={chapter.steps.pattern.name}>
        <p>Look at each pair. What's different?</p>
      </Top>
      <ul className="pairs" lang="fi">
        {chapter.noticing.pairs.map(([a, b]) => (
          <li key={a}>
            <span>{a}</span>
            <b>{b}</b>
          </li>
        ))}
      </ul>
      <Choose c={chapter.noticing.ask} onPick={() => setSeen(true)} />
      {seen && (
        <>
          <PatternPractice chapter={chapter} />
          <button
            className="primary wide"
            onClick={() => {
              setI(0)
              scrollTo(0, 0)
            }}
          >
            Try it yourself
          </button>
        </>
      )}
    </div>
  )
}
