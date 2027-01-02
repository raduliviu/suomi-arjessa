import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Chapter, Line } from '../../content/types.ts'
import { FlagButton, NextStep, TypeBox } from '../screens/bits.tsx'
import css from './Conversation.module.css'
import { Feedback } from './Feedback.tsx'
import { StepFrame } from './StepFrame.tsx'
import { Talk } from './Talk.tsx'

/** A typed conversation, with the task beside it. What is said back is up to the chapter. */
export function Conversation({
  chapter,
  log,
  task,
  hint,
  onSay,
  result,
  again,
}: {
  chapter: Chapter
  log: (Pick<Line, 'who' | 'fi'> & { en?: string })[]
  task: ReactNode
  /** What could be said now. */
  hint: string
  onSay: (said: string) => void
  /** Set when the conversation is over. */
  result?: { title: string; tips: string[] }
  again: { label: string; onClick: () => void }
}) {
  const [helpAt, setHelpAt] = useState<number>()
  const [english, setEnglish] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  // Help is for one line. The next one starts without it.
  const help = helpAt === log.length
  const last = log.at(-1)!
  useEffect(() => {
    if (log.length > 1) end.current?.scrollIntoView({ block: 'nearest' })
  }, [log])

  return (
    <StepFrame chapter={chapter} title={chapter.steps.roleplay.name} wide>
      <div className={css.columns}>
        <div className={css.task}>{task}</div>
        <div>
          <Talk live english={english} lines={log} />
          {!result && (
            <>
              <TypeBox key={log.length} label="Say it aloud, then type it" button="Say it" onAnswer={onSay} />
              <div className="row chips">
                <button aria-pressed={help} onClick={() => setHelpAt(help ? undefined : log.length)}>
                  Help me
                </button>
                <button aria-pressed={english} onClick={() => setEnglish(!english)}>
                  English
                </button>
              </div>
              {help && (
                <p className="tip">
                  You could say: <b lang="fi">{hint}</b>
                </p>
              )}
            </>
          )}
          {result && (
            <>
              <Feedback live tone="good" title={result.title}>
                {result.tips.length > 0 ? (
                  <>
                    <p>For next time:</p>
                    <ul>
                      {result.tips.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>Nothing to fix. Hyvää työtä!</p>
                )}
              </Feedback>
              <button onClick={again.onClick}>{again.label}</button>
              <NextStep chapter={chapter} from="roleplay" />
            </>
          )}
          <FlagButton key={last.fi} text={last.fi} />
          <div ref={end} />
        </div>
      </div>
    </StepFrame>
  )
}
