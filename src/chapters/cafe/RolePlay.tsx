import { useEffect, useRef, useState } from 'react'
import { hint, MENU, reply, start, TASKS, wrapUp } from './barista.ts'
import type { Chapter } from '../../../content/types.ts'
import { useProgress } from '../../lib/progress-context.ts'
import { speak } from '../../lib/speech.ts'
import { FlagButton, Listen, NextStep, Top, TypeBox } from '../../screens/bits.tsx'

export function RolePlay({ chapter }: { chapter: Chapter }) {
  const { state, setStep } = useProgress()
  const [t, setT] = useState(0)
  const [visit, setVisit] = useState(start)
  const [help, setHelp] = useState(false)
  const [english, setEnglish] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const task = TASKS[t]!
  const done = visit.stage === 'done'
  const last = visit.log.at(-1)!
  useEffect(() => {
    if (visit.log.length > 1) end.current?.scrollIntoView({ block: 'nearest' })
  }, [visit])

  const answer = (said: string) => {
    const next = reply(visit, said)
    setVisit(next)
    setHelp(false)
    speak(next.log.at(-1)!.fi)
    if (next.stage === 'done' && !state.steps[chapter.id]?.roleplay?.done)
      setStep(chapter.id, 'roleplay', { done: true, position: 0 })
  }
  const begin = (k: number) => {
    setT(k)
    setVisit(start())
    setHelp(false)
  }
  const asPlanned = MENU.every((m) => (visit.cart[m.base] ?? 0) === (task.cart[m.base] ?? 0)) && visit.paid === task.pay
  const tips = wrapUp(visit)

  return (
    <div className="page">
      <Top chapter={chapter} title="Order from the barista">
        <p>
          <b>Your order:</b> {task.text}
        </p>
      </Top>
      <p className="menu" lang="fi">
        {MENU.map((m) => (
          <span key={m.base}>
            {m.base} <b>{m.price} €</b>
          </span>
        ))}
      </p>
      <ol className="talk" aria-live="polite">
        {visit.log.map((l, i) => (
          <li key={i} className={l.who}>
            <div>
              <b lang="fi">{l.fi}</b>
              {english && l.en && <span>{l.en}</span>}
            </div>
            {l.who === 'staff' && <Listen text={l.fi} />}
          </li>
        ))}
      </ol>
      {!done && (
        <>
          <TypeBox key={visit.log.length} label="Say it aloud, then type it" button="Say it" onAnswer={answer} />
          <div className="row chips">
            <button aria-pressed={help} onClick={() => setHelp(!help)}>
              Help me
            </button>
            <button aria-pressed={english} onClick={() => setEnglish(!english)}>
              English
            </button>
          </div>
          {help && (
            <p className="tip">
              You could say: <b lang="fi">{hint(visit, task.example)}</b>
            </p>
          )}
        </>
      )}
      {done && (
        <div className="feedback correct" role="status">
          <b>
            {asPlanned
              ? 'You got exactly what you wanted.'
              : "You ordered and paid in Finnish. It wasn't quite the order above, but that happens in cafés too."}
          </b>
          {tips.length > 0 ? (
            <>
              <p>For next time:</p>
              <ul>
                {tips.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>Nothing to fix. Hyvää työtä!</p>
          )}
        </div>
      )}
      {done && (
        <>
          <button onClick={() => begin((t + 1) % TASKS.length)}>Order something else</button>
          <NextStep chapter={chapter} from="roleplay" />
        </>
      )}
      <FlagButton key={last.fi} text={last.fi} />
      <div ref={end} />
    </div>
  )
}
