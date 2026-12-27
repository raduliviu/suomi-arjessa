import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { Listen, Top } from './bits.tsx'

export function Mission() {
  const { state, setStep } = useApp()
  const done = !!state.steps.cafe?.mission?.done
  return (
    <div className="page">
      <Top title="Your mission">
        <p>{cafe.mission.task} These three lines are all you need.</p>
      </Top>
      <ul className="words">
        {cafe.mission.script.map((l) => (
          <li key={l.fi}>
            <div>
              <b lang="fi">{l.fi}</b>
              <span>{l.en}</span>
            </div>
            <Listen text={l.fi} />
          </li>
        ))}
      </ul>
      <h2>If they switch to English</h2>
      <p>
        It happens a lot, and they mean it kindly. Try this line, or just say <i lang="fi">kiitos</i> and count it
        anyway.
      </p>
      <ul className="words">
        <li>
          <div>
            <b lang="fi">{cafe.mission.rescue.fi}</b>
            <span>{cafe.mission.rescue.en}</span>
          </div>
          <Listen text={cafe.mission.rescue.fi} />
        </li>
      </ul>
      <p className="tip">
        This week, also try one ten-minute chat with a person: a tutor, a language café or a patient colleague. No app
        replaces that.
      </p>
      <button className="primary wide" onClick={() => setStep('cafe', 'mission', { done: !done, position: 0 })}>
        {done ? 'Done! Tap to undo' : 'I did it'}
      </button>
    </div>
  )
}
