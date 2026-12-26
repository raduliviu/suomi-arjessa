import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { Listen, Top } from './bits.tsx'

export function Mission() {
  const { state, setStep } = useApp()
  const done = !!state.steps.mission?.done
  return <div className="page">
    <Top title="Your mission"><p>{cafe.mission.task} These three lines are all you need.</p></Top>
    <ul className="words">{cafe.mission.script.map((l) => <li key={l.fi}><div><b lang="fi">{l.fi}</b><span>{l.en}</span></div><Listen text={l.fi} /></li>)}</ul>
    <p>If they switch to English, that's normal. Say <i lang="fi">kiitos</i> and count it anyway.</p>
    <button className="primary wide" onClick={() => setStep('mission', { done: !done, position: 0 })}>{done ? 'Done! Tap to undo' : 'I did it'}</button>
  </div>
}
