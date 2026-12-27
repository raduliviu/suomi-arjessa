import { useState } from 'react'
import type { Chapter, SoundSet } from '../../content/types.ts'
import { useFinnishVoice } from '../lib/speech.ts'
import { Choose, FlagButton, Listen, NextStep, Top, VoiceMenu } from './bits.tsx'

const Set = ({ set }: { set: SoundSet[] }) => (
  <ul className="words">
    {set.map((s) => (
      <li key={s.fi}>
        <div>
          <b lang="fi">{s.fi}</b>
          <span>{s.en}</span>
        </div>
        <Listen text={s.fi} />
      </li>
    ))}
  </ul>
)

export function Ear({ chapter }: { chapter: Chapter }) {
  const rounds = chapter.sounds.length * 2
  const voice = useFinnishVoice()
  const [plan] = useState(() =>
    Array.from({ length: rounds }, (_, i) => {
      const set = chapter.sounds[i % chapter.sounds.length]!
      return { set, word: set[Math.floor(Math.random() * set.length)]! }
    }),
  )
  const [i, setI] = useState(-1)
  const [right, setRight] = useState<boolean>()
  const [score, setScore] = useState(0)
  const round = plan[i]

  if (!voice || i < 0)
    return (
      <div className="page">
        <Top chapter={chapter} title="Train your ear">
          <p>In Finnish, holding a sound longer makes a different word. A double letter means a long sound.</p>
        </Top>
        <VoiceMenu />
        {chapter.sounds.map((s) => (
          <section key={s[0]!.fi}>
            <Set set={s} />
          </section>
        ))}
        <p className="tip">
          {voice
            ? 'This is a computer voice. If two words sound the same to you, it may be the voice and not your ear.'
            : "There's no Finnish voice on this device. Say each word aloud and exaggerate the long sounds."}
        </p>
        {voice ? (
          <button
            className="primary wide"
            onClick={() => {
              setI(0)
              scrollTo(0, 0)
            }}
          >
            Test my ear
          </button>
        ) : (
          <NextStep chapter={chapter} from="ear" />
        )}
        {chapter.sounds.slice(0, 1).map((s) => (
          <FlagButton key="f" text={s.map((x) => x.fi).join(' / ')} />
        ))}
      </div>
    )
  if (!round)
    return (
      <div className="page">
        <Top chapter={chapter} title="Ear trained" />
        <p>
          You heard {score} of {rounds}. These differences are hard for most learners, so a short go now and then helps
          more than one long one.
        </p>
        <button
          onClick={() => {
            setScore(0)
            setRight(undefined)
            setI(0)
          }}
        >
          Go again
        </button>
        <NextStep chapter={chapter} from="ear" />
      </div>
    )
  return (
    <div className="page">
      <Top chapter={chapter} title="Which did you hear?">
        <progress value={i} max={rounds} aria-label={`${i + 1} of ${rounds}`} />
      </Top>
      <div className="exercise" key={i}>
        <div className="row">
          <Listen
            text={round.word.fi}
            label={right === undefined ? 'Play the word' : undefined}
            hidden={right === undefined}
          />
        </div>
        <Choose
          lang="fi"
          c={{ question: '', options: round.set.map((s) => s.fi), answer: round.word.fi }}
          onPick={(ok) => {
            setRight(ok)
            if (ok) setScore(score + 1)
          }}
        />
        {right !== undefined && (
          <>
            <div className={`feedback ${right ? 'correct' : 'wrong'}`} role="status">
              <b>{right ? 'Oikein! Correct.' : `It was ${round.word.fi}, ${round.word.en}.`}</b>
              <p>Play them side by side:</p>
              <Set set={round.set} />
            </div>
            <button
              className="primary wide"
              autoFocus
              onClick={() => {
                setRight(undefined)
                setI(i + 1)
              }}
            >
              Next
            </button>
          </>
        )}
      </div>
    </div>
  )
}
