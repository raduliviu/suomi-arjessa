import { useState } from 'react'
import { cafe } from '../../content/cafe.ts'
import { checkAnswer, type Result } from '../lib/answer.ts'
import { useApp } from '../lib/context.ts'
import { dueIds } from '../lib/review.ts'
import { FlagButton, Listen, Top, TypeBox } from './bits.tsx'

export function Review() {
  const { state, gradeWord, go } = useApp()
  const [queue] = useState(() => dueIds(state.cards, new Date()).filter((id) => cafe.words.some((w) => w.id === id)))
  const [i, setI] = useState(0)
  const [result, setResult] = useState<Result>()
  const word = cafe.words.find((w) => w.id === queue[i])
  if (!word) return <div className="page"><Top title="Review" /><p>{queue.length ? 'All caught up. Hyvää työtä!' : 'Nothing to review right now.'}</p><button className="primary wide" onClick={() => go('home')}>Back to the café</button></div>
  const accepted = word.spoken ? [word.fi, word.spoken] : [word.fi]
  return <div className="page">
    <Top title="Review"><progress value={i} max={queue.length} aria-label={`Word ${i + 1} of ${queue.length}`} /></Top>
    <div className="exercise" key={word.id}>
      <h2>{word.en}</h2>
      {!result && <TypeBox label="In Finnish" onAnswer={(v) => { const r = checkAnswer(v, accepted); setResult(r); gradeWord(word.id, r) }} />}
      {!result && <button className="link" onClick={() => { setResult('wrong'); gradeWord(word.id, 'wrong') }}>I don't remember</button>}
      <div aria-live="polite">{result && <div className={`feedback ${result}`}><b>{result === 'correct' ? 'Oikein! Correct.' : result === 'almost' ? 'Almost. Mind the dots.' : 'Here it is:'}</b><p className="big" lang="fi">{word.fi}</p><Listen text={word.fi} /></div>}</div>
      {result && <><button className="primary wide" autoFocus onClick={() => { setResult(undefined); setI(i + 1) }}>Next</button><FlagButton text={word.fi} /></>}
    </div>
  </div>
}
