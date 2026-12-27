import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { Talk } from '../components/Talk.tsx'
import { speakAll, useFinnishVoice } from '../lib/speech.ts'
import css from './ListenIn.module.css'
import { Choose, FlagButton, NextStep, VoiceMenu } from './bits.tsx'

export function ListenIn({ chapter }: { chapter: Chapter }) {
  const { lines, gist, detail } = chapter.conversation
  const voice = useFinnishVoice()
  const [stage, setStage] = useState(0)
  const [now, setNow] = useState<number>()
  const [everyday, setEveryday] = useState(false)
  const [english, setEnglish] = useState(false)
  const text = (l: (typeof lines)[number]) => (everyday && l.spoken) || l.fi
  const showText = !voice || stage > 0
  return (
    <StepFrame
      chapter={chapter}
      title="Listen in"
      intro={
        voice
          ? "You're next in the queue. Listen to the customer in front of you. You won't catch every word, and that's fine."
          : "This device has no Finnish voice, so read along instead. You won't know every word, and that's fine."
      }
    >
      <VoiceMenu />
      {voice && (
        <button
          className="primary"
          onClick={() =>
            speakAll(
              lines.map((l) => ({ who: l.who, text: text(l) })),
              setNow,
            )
          }
        >
          {stage > 0 ? 'Play it again' : 'Play the conversation'}
        </button>
      )}
      {showText && <Talk lines={lines.map((l) => ({ ...l, fi: text(l) }))} english={english} now={now} />}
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
