import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Talk } from '../components/Talk.tsx'
import css from './ReadAlong.module.css'
import { Choose, FlagButton, NextStep } from './bits.tsx'

export function ReadAlong({ chapter }: { chapter: Chapter }) {
  const { lines, gist, detail } = chapter.conversation
  const [stage, setStage] = useState(0)
  const [everyday, setEveryday] = useState(false)
  const [english, setEnglish] = useState(false)
  const text = (l: (typeof lines)[number]) => (everyday && l.spoken) || l.fi
  return (
    <StepFrame
      chapter={chapter}
      title={chapter.steps.listen.name}
      intro="You're next in the queue. Read what the customer in front of you and the barista say. You won't know every word, and that's fine."
    >
      <Talk lines={lines.map((l) => ({ ...l, fi: text(l) }))} english={english} />
      {stage > 0 && (
        <div className="row chips">
          <button aria-pressed={english} onClick={() => setEnglish(!english)}>
            English
          </button>
          <button aria-pressed={everyday} onClick={() => setEveryday(!everyday)}>
            Everyday speech
          </button>
        </div>
      )}
      {everyday && stage > 0 && (
        <p className="tip">
          This is closer to what you'll hear at the counter. Learn to recognise it. Your own standard Finnish will be
          understood everywhere.
        </p>
      )}
      <div className={css.questions}>
        <Choose verdict c={gist} onPick={() => setStage(1)} />
        {stage > 0 && <Choose verdict c={detail} onPick={() => setStage(2)} />}
      </div>
      {stage > 1 && (
        <>
          <NextStep chapter={chapter} from="listen" />
          <FlagButton text={lines.map((l) => text(l)).join(' / ')} />
        </>
      )}
    </StepFrame>
  )
}
