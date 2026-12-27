import { useState } from 'react'
import type { Chapter } from '../../content/types.ts'
import { Feedback } from '../components/Feedback.tsx'
import { StepFrame } from '../components/StepFrame.tsx'
import { WordList } from '../components/WordList.tsx'
import { useFinnishVoice } from '../lib/speech.ts'
import { Choose, FlagButton, Listen, NextStep, VoiceMenu } from './bits.tsx'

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
      <StepFrame
        chapter={chapter}
        title="Train your ear"
        intro="In Finnish, holding a sound longer makes a different word. A double letter means a long sound."
      >
        <VoiceMenu />
        {chapter.sounds.map((s) => (
          <section key={s[0]!.fi}>
            <WordList words={s} />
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
      </StepFrame>
    )
  if (!round)
    return (
      <StepFrame chapter={chapter} title="Ear trained">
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
      </StepFrame>
    )
  return (
    <StepFrame chapter={chapter} title="Which did you hear?" progress={{ at: i + 1, of: rounds }}>
      <div key={i}>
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
            <Feedback
              live
              tone={right ? 'good' : 'bad'}
              title={right ? 'Oikein! Correct.' : `It was ${round.word.fi}, ${round.word.en}.`}
            >
              <p>Play them side by side:</p>
              <WordList words={round.set} />
            </Feedback>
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
    </StepFrame>
  )
}
