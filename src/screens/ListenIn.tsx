import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { speakAll, useFinnishVoice } from '../lib/speech.ts'
import { Choose, FlagButton, Listen, NextStep, Top, VoiceMenu } from './bits.tsx'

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
    <div className="page">
      <Top chapter={chapter} title="Listen in">
        <p>
          {voice
            ? "You're next in the queue. Listen to the customer in front of you. You won't catch every word, and that's fine."
            : "This device has no Finnish voice, so read along instead. You won't know every word, and that's fine."}
        </p>
      </Top>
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
      {showText && (
        <ol className="talk">
          {lines.map((l, i) => (
            <li key={l.fi} className={`${l.who}${i === now ? ' now' : ''}`}>
              <div>
                <b lang="fi">{text(l)}</b>
                {english && <span>{l.en}</span>}
              </div>
              <Listen text={text(l)} />
            </li>
          ))}
        </ol>
      )}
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
      <Choose c={gist} onPick={() => setStage(1)} />
      {stage > 0 && <Choose c={detail} onPick={() => setStage(2)} />}
      {stage > 1 && (
        <>
          <NextStep chapter={chapter} from="listen" />
          <FlagButton text={lines.map((l) => text(l)).join(' / ')} />
        </>
      )}
    </div>
  )
}
