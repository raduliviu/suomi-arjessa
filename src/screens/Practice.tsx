import { useState } from 'react'
import { cafe } from '../../content/cafe.ts'
import type { Exercise } from '../../content/types.ts'
import { checkAnswer, type Result } from '../lib/answer.ts'
import { useApp } from '../lib/context.ts'
import { useFinnishVoice } from '../lib/speech.ts'
import { FlagButton, Listen, Top, TypeBox } from './bits.tsx'
import { Recorder } from './Recorder.tsx'

const all = cafe.exercises
const verdict: Record<Result, string> = { correct: 'Oikein! Correct.', almost: 'Almost. Mind the dots.', wrong: 'Not quite.' }
const solution = (e: Exercise) => e.kind === 'listen' ? `${e.say} = ${e.answer}` : e.kind === 'gap' ? [e.before, e.answers[0], e.after].join(' ').trim() : e.kind === 'type' ? e.answers[0]! : e.say

function One({ e, onNext }: { e: Exercise; onNext(): void }) {
  const { state, gradeWord } = useApp()
  const voice = useFinnishVoice()
  const [result, setResult] = useState<Result>()
  const [given, setGiven] = useState('')
  const answer = (text: string, r: Result) => {
    setGiven(text)
    setResult(r)
    // Practice often shows the word, so a right answer here must not push back a word already in review.
    if (r !== 'correct' || !state.cards[e.wordId]) gradeWord(e.wordId, r)
  }

  return <div className="exercise">
    {e.kind === 'listen' && <>
      <h2>{voice ? 'What do you hear?' : 'What does this mean?'}</h2>
      {voice ? <div className="row"><Listen text={e.say} /></div> : <p className="big" lang="fi">{e.say}</p>}
      <div className="options">{e.options.map((o) => <button key={o} disabled={!!result} className={result && o === e.answer ? 'right' : result && o === given ? 'wrong' : ''}
        onClick={() => answer(o, o === e.answer ? 'correct' : 'wrong')}>{o}</button>)}</div>
    </>}
    {e.kind === 'gap' && <>
      <h2>{e.en}</h2><p className="big" lang="fi">{e.before} <span className="gap">{result ? given : e.base + '?'}</span> {e.after}</p>
      {!result && <TypeBox label={`The right form of "${e.base}"`} onAnswer={(v) => answer(v, checkAnswer(v, e.answers))} />}
    </>}
    {e.kind === 'type' && <>
      <h2>Say it in Finnish: {e.prompt}</h2>
      {result ? <p className="big" lang="fi">{given}</p> : <TypeBox label="In Finnish" onAnswer={(v) => answer(v, checkAnswer(v, e.answers))} />}
    </>}
    {e.kind === 'say' && <>
      <h2>Say it aloud: {e.en}</h2><p className="big" lang="fi">{e.say}</p>
      <div className="row"><Listen text={e.say} /></div><Recorder />
    </>}

    <div aria-live="polite">{result && <div className={`feedback ${result}`}>
      <b>{verdict[result]}</b>
      {result !== 'correct' && <p lang="fi">{solution(e)}</p>}
      {'why' in e && e.why && <p>{e.why}</p>}
      {result !== 'correct' && <p>This word will come back in review.</p>}
    </div>}</div>
    {(result || e.kind === 'say') && <button className="primary wide" autoFocus={!!result} onClick={onNext}>{e.kind === 'say' ? "I've said it" : 'Next'}</button>}
    {(result || e.kind === 'say') && <FlagButton text={solution(e)} />}
  </div>
}

export function Practice() {
  const { state, setStep, go } = useApp()
  const saved = state.steps.practice
  const [i, setI] = useState(saved && !saved.done ? Math.min(saved.position, all.length - 1) : 0)
  const e = all[i]
  if (!e) return <div className="page"><Top title="Practice done" /><p>Hyvä! That's all {all.length}. Anything you missed will come back in review, first soon and then less and less often.</p>
    <button className="primary wide" onClick={() => go('mission')}>See your mission</button></div>
  return <div className="page">
    <Top title="Practice"><progress value={i} max={all.length} aria-label={`Exercise ${i + 1} of ${all.length}`} /></Top>
    <One key={e.id} e={e} onNext={() => {
      const last = i + 1 >= all.length
      setStep('practice', { done: last || !!saved?.done, position: last ? 0 : i + 1 })
      setI(i + 1)
    }} />
  </div>
}
