import { useState } from 'react'
import { hint, MENU, reply, start, TASKS, wrapUp } from './barista.ts'
import type { Chapter } from '../../../content/types.ts'
import { Conversation } from '../../components/Conversation.tsx'
import { useProgress } from '../../lib/progress-context.ts'
import css from './RolePlay.module.css'

export function RolePlay({ chapter }: { chapter: Chapter }) {
  const { state, setStep } = useProgress()
  const [t, setT] = useState(0)
  const [visit, setVisit] = useState(start)
  const task = TASKS[t]!

  const answer = (said: string) => {
    const next = reply(visit, said)
    setVisit(next)
    if (next.stage === 'done' && !state.steps[chapter.id]?.roleplay?.done)
      setStep(chapter.id, 'roleplay', { done: true, position: 0 })
  }
  const asPlanned = MENU.every((m) => (visit.cart[m.base] ?? 0) === (task.cart[m.base] ?? 0)) && visit.paid === task.pay
  const title = asPlanned
    ? 'You got exactly what you wanted.'
    : "You ordered and paid in Finnish. It wasn't quite the order you were given, but that happens in cafés too."

  return (
    <Conversation
      chapter={chapter}
      log={visit.log}
      hint={hint(visit, task.example)}
      onSay={answer}
      result={visit.stage === 'done' ? { title, tips: wrapUp(visit) } : undefined}
      again={{
        label: 'Order something else',
        onClick: () => {
          setT((t + 1) % TASKS.length)
          setVisit(start())
        },
      }}
      task={
        <>
          <p>
            <b>Your order:</b> {task.text}
          </p>
          <p className={css.menu} lang="fi">
            {MENU.map((m) => (
              <span key={m.base}>
                {m.base} <b>{m.price} €</b>
              </span>
            ))}
          </p>
        </>
      }
    />
  )
}
