import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { useProgress } from '../lib/progress-context.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Choose, NextStep } from './bits.tsx'
import { Exercise } from './Exercise.tsx'
import css from './Pattern.module.css'

export function Pattern({ chapter }: { chapter: Chapter }) {
  const { state, setStep, gradeWord } = useProgress()
  const { PatternPractice } = partsOf(chapter.id)
  const [seen, setSeen] = useState(false)
  const count = chapter.gaps.length
  const saved = state.steps[chapter.id]?.pattern
  // Saved positions count from 1. 0 is the explanation.
  const [i, setI] = useState(saved && !saved.done ? Math.min(saved.position, count) - 1 : -1)
  const open = (k: number) => {
    const last = k >= count
    setStep(chapter.id, 'pattern', { done: last || !!saved?.done, position: last ? 0 : k + 1 })
    setI(k)
  }
  const gap = chapter.gaps[i]
  if (i >= count)
    return (
      <StepFrame chapter={chapter} title="That's the pattern">
        <p>
          You don't need to get it right every time. People will understand <i lang="fi">kaksi kahvi</i>, and the ending
          will settle in as you hear it again and again.
        </p>
        <NextStep chapter={chapter} from="pattern" />
      </StepFrame>
    )
  if (gap)
    return (
      <StepFrame chapter={chapter} title="Try it" progress={{ at: i + 1, of: count }}>
        <Exercise
          key={gap.id}
          e={gap}
          onNext={() => open(i + 1)}
          onResult={(r) => {
            if (r !== 'correct' || !state.cards[gap.wordId]) gradeWord(gap.wordId, r)
          }}
        />
      </StepFrame>
    )
  return (
    <StepFrame chapter={chapter} title={chapter.steps.pattern.name} intro="Look at each pair. What's different?">
      <ul className={css.pairs} lang="fi">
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
              open(0)
              scrollTo(0, 0)
            }}
          >
            Try it yourself
          </button>
        </>
      )}
    </StepFrame>
  )
}
