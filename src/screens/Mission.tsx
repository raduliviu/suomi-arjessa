import type { Chapter } from '../../content/types.ts'
import { useProgress } from '../lib/progress-context.ts'
import { Listen, Top } from './bits.tsx'

export function Mission({ chapter }: { chapter: Chapter }) {
  const { state, setStep } = useProgress()
  const done = !!state.steps[chapter.id]?.mission?.done
  return (
    <div className="page">
      <Top chapter={chapter} title="Your mission">
        <p>{chapter.mission.task} These three lines are all you need.</p>
      </Top>
      <ul className="words">
        {chapter.mission.script.map((l) => (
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
            <b lang="fi">{chapter.mission.rescue.fi}</b>
            <span>{chapter.mission.rescue.en}</span>
          </div>
          <Listen text={chapter.mission.rescue.fi} />
        </li>
      </ul>
      <p className="tip">
        This week, also try one ten-minute chat with a person: a tutor, a language café or a patient colleague. No app
        replaces that.
      </p>
      <button className="primary wide" onClick={() => setStep(chapter.id, 'mission', { done: !done, position: 0 })}>
        {done ? 'Done! Tap to undo' : 'I did it'}
      </button>
    </div>
  )
}
