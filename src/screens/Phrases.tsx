import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { useProgress } from '../lib/progress-context.ts'
import { lessonFor } from '../lib/lesson.ts'
import { FlagButton, Listen, NextStep, Top } from './bits.tsx'
import { Exercise } from './Exercise.tsx'
import { Recorder } from './Recorder.tsx'

export function Phrases({ chapter }: { chapter: Chapter }) {
  const { state, setStep, gradeWord } = useProgress()
  const [lesson] = useState(() => lessonFor(chapter))
  const saved = state.steps[chapter.id]?.phrases
  const [i, setI] = useState(saved && !saved.done ? Math.min(saved.position, lesson.length - 1) : 0)
  const item = lesson[i]
  const next = () => {
    const last = i + 1 >= lesson.length
    setStep(chapter.id, 'phrases', { done: last || !!saved?.done, position: last ? 0 : i + 1 })
    setI(i + 1)
  }
  if (!item)
    return (
      <div className="page">
        <Top chapter={chapter} title="Phrases done" />
        <p>
          Hyvä! You have everything you need to order. Anything you missed comes back in review, soon at first and then
          less and less often.
        </p>
        <NextStep chapter={chapter} from="phrases" />
      </div>
    )
  const w = item.kind === 'card' ? item.word : undefined
  return (
    <div className="page">
      <Top chapter={chapter} title={item.group}>
        <progress value={i} max={lesson.length} aria-label={`${i + 1} of ${lesson.length}`} />
      </Top>
      {w && (
        <div className="card" key={w.id}>
          <p className="quiet">{w.receptive ? "You'll hear this" : 'Say it aloud, twice'}</p>
          <div className="row">
            <p className="big" lang="fi">
              {w.fi}
            </p>
            <Listen text={w.fi} />
          </div>
          <p>{w.en}</p>
          {w.spoken && (
            <p className="quiet">
              In everyday speech: <i lang="fi">{w.spoken}</i>
            </p>
          )}
          {w.note && <p className="quiet">{w.note}</p>}
          {!w.receptive && w.fi.includes(' ') && <Recorder />}
          <button className="primary wide" onClick={next}>
            Next
          </button>
          <FlagButton text={w.fi} />
        </div>
      )}
      {item.kind === 'recall' && (
        <Exercise
          key={item.exercise.id}
          e={item.exercise}
          onNext={next}
          onResult={(r) => {
            if (r !== 'correct' || !state.cards[item.exercise.wordId]) gradeWord(item.exercise.wordId, r)
          }}
        />
      )}
    </div>
  )
}
