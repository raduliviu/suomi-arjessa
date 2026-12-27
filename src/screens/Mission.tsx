import type { Chapter } from '../../content/types.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import { WordList } from '../components/WordList.tsx'
import { useProgress } from '../lib/progress-context.ts'

export function Mission({ chapter }: { chapter: Chapter }) {
  const { state, setStep } = useProgress()
  const done = !!state.steps[chapter.id]?.mission?.done
  return (
    <StepFrame
      chapter={chapter}
      title="Your mission"
      intro={`${chapter.mission.task} These three lines are all you need.`}
    >
      <WordList words={chapter.mission.script} />
      <h2>If they switch to English</h2>
      <p>
        It happens a lot, and they mean it kindly. Try this line, or just say <i lang="fi">kiitos</i> and count it
        anyway.
      </p>
      <WordList words={[chapter.mission.rescue]} />
      <p className="tip">
        This week, also try one ten-minute chat with a person: a tutor, a language café or a patient colleague. No app
        replaces that.
      </p>
      <button className="primary wide" onClick={() => setStep(chapter.id, 'mission', { done: !done, position: 0 })}>
        {done ? 'Done! Tap to undo' : 'I did it'}
      </button>
    </StepFrame>
  )
}
