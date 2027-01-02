import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { Rules } from '../components/Rules.tsx'
import { patternFor } from '../lib/lesson.ts'
import { useProgress } from '../lib/progress-context.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Choose, NextStep } from './bits.tsx'
import { Exercise } from './Exercise.tsx'
import css from './Pattern.module.css'

export function Pattern({ chapter }: { chapter: Chapter }) {
  const { state, advance, gradeWord } = useProgress()
  const { PatternPractice } = partsOf(chapter.id)
  const [seen, setSeen] = useState(false)
  const [items] = useState(() => patternFor(chapter))
  const count = items.length
  const saved = state.steps[chapter.id]?.pattern
  // Saved positions count from 1. 0 is the explanation.
  const [i, setI] = useState(saved && !saved.done ? Math.min(saved.position, count) - 1 : -1)
  const open = (k: number) => {
    advance(chapter.id, 'pattern', { done: k >= count, position: k + 1 })
    setI(k)
  }
  const item = items[i]
  if (i >= count)
    return (
      <StepFrame chapter={chapter} title="That's the pattern">
        <p>
          {chapter.patternDone.map((t, k) =>
            typeof t === 'string' ? (
              t
            ) : (
              <i key={k} lang="fi">
                {t.fi}
              </i>
            ),
          )}
        </p>
        <p>You can look the rules up whenever you like, under Grammar in the menu.</p>
        <NextStep chapter={chapter} from="pattern" />
      </StepFrame>
    )
  if (item?.kind === 'rule')
    return (
      <StepFrame chapter={chapter} title={item.topic.title} progress={{ at: i + 1, of: count }}>
        <p>{item.topic.summary}</p>
        <Rules topic={item.topic} />
        <button className="primary wide" onClick={() => open(i + 1)}>
          Try it yourself
        </button>
      </StepFrame>
    )
  if (item)
    return (
      <StepFrame chapter={chapter} title="Try it" progress={{ at: i + 1, of: count }}>
        <Exercise
          key={item.exercise.id}
          e={item.exercise}
          onNext={() => open(i + 1)}
          onResult={(r) => {
            const { cardId } = item.exercise
            if (r !== 'correct' || !state.cards[cardId]) gradeWord(cardId, r)
          }}
        />
      </StepFrame>
    )
  return (
    <StepFrame chapter={chapter} title={chapter.steps.pattern.name} intro={chapter.noticing.intro}>
      <ul className={css.pairs} lang="fi">
        {chapter.noticing.pairs.map(([a, b]) => (
          <li key={a}>
            <span>{a}</span>
            <b>{b}</b>
          </li>
        ))}
      </ul>
      <Choose verdict c={chapter.noticing.ask} onPick={() => setSeen(true)} />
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
