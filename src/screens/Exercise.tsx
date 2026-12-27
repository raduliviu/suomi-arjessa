import { useState } from 'react'
import type { Exercise as E } from '../../content/types.ts'
import { checkAnswer, type Result } from '../lib/answer.ts'
import { useFinnishVoice } from '../lib/speech.ts'
import { Feedback } from '../components/Feedback.tsx'
import { Choose, FlagButton, Listen, TypeBox } from './bits.tsx'
import css from './Exercise.module.css'

const verdict: Record<Result, string> = {
  correct: 'Oikein! Correct.',
  almost: 'Almost. Mind the dots.',
  wrong: 'Not quite.',
}
const tone = { correct: 'good', almost: 'plain', wrong: 'bad' } as const
const solution = (e: E) =>
  e.kind === 'choose' ? e.say : e.kind === 'gap' ? `${e.before} ${e.answers[0]}` : e.answers[0]!

function Build({ tiles, onAnswer }: { tiles: string[]; onAnswer: (v: string) => void }) {
  const [used, setUsed] = useState<number[]>([])
  return (
    <div>
      <div className={css.built} aria-live="polite" lang="fi">
        {used.map((k) => (
          <button key={k} onClick={() => setUsed(used.filter((x) => x !== k))} aria-label={`Remove ${tiles[k]}`}>
            {tiles[k]}
          </button>
        ))}
      </div>
      <div className="row" lang="fi">
        {tiles.map((t, k) => (
          <button key={k} disabled={used.includes(k)} onClick={() => setUsed([...used, k])}>
            {t}
          </button>
        ))}
      </div>
      <button
        className="primary wide"
        disabled={!used.length}
        onClick={() => onAnswer(used.map((k) => tiles[k]).join(' '))}
      >
        Check
      </button>
    </div>
  )
}

export function Exercise({ e, onResult, onNext }: { e: E; onResult: (r: Result) => void; onNext: () => void }) {
  const voice = useFinnishVoice()
  const [result, setResult] = useState<Result>()
  const [given, setGiven] = useState('')
  const answer = (text: string, r: Result) => {
    setGiven(text)
    setResult(r)
    onResult(r)
  }
  const check = (v: string) => {
    if (e.kind !== 'choose') answer(v, checkAnswer(v, e.answers))
  }

  return (
    <div>
      {e.kind === 'choose' && (
        <>
          <h2>{voice ? 'What do you hear?' : 'What does this mean?'}</h2>
          {voice && !result ? (
            <div className="row">
              <Listen text={e.say} label="Play" hidden />
            </div>
          ) : (
            <p className="big" lang="fi">
              {e.say}
            </p>
          )}
          <Choose
            c={{ question: '', options: e.options, answer: e.answer }}
            onPick={(ok) => answer('', ok ? 'correct' : 'wrong')}
          />
        </>
      )}
      {e.kind === 'gap' && (
        <>
          <h2>{e.en}</h2>
          <p className="big" lang="fi">
            {e.before} <span className={css.gap}>{result ? given : `${e.base}?`}</span>
          </p>
          {!result && <TypeBox label={`The right form of "${e.base}"`} onAnswer={check} />}
        </>
      )}
      {(e.kind === 'type' || e.kind === 'build') && (
        <>
          <h2>Say it in Finnish: {e.prompt}</h2>
          {result ? (
            <p className="big" lang="fi">
              {given}
            </p>
          ) : e.kind === 'type' ? (
            <TypeBox label="In Finnish" onAnswer={check} />
          ) : (
            <Build tiles={e.tiles} onAnswer={check} />
          )}
        </>
      )}
      {!result && e.kind !== 'choose' && e.kind !== 'gap' && (
        <button className="link" onClick={() => answer('…', 'wrong')}>
          I don't remember
        </button>
      )}

      <div aria-live="polite">
        {result && (
          <Feedback tone={tone[result]} title={verdict[result]}>
            {(result !== 'correct' || e.kind === 'build') && (
              <div className={css.solution}>
                <p className={css.answer} lang="fi">
                  {solution(e)}
                </p>
                <Listen text={solution(e)} />
              </div>
            )}
            {e.kind === 'choose' && result === 'wrong' && <p>It means: {e.answer}</p>}
            {e.kind === 'gap' && <p>{e.why}</p>}
          </Feedback>
        )}
      </div>
      {result && (
        <>
          <button className="primary wide" autoFocus onClick={onNext}>
            Next
          </button>
          <FlagButton text={solution(e)} />
        </>
      )}
    </div>
  )
}
