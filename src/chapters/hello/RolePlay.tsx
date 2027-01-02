import { useState } from 'react'
import { hint, MEETINGS, reply, start, wrapUp } from './neighbour.ts'
import type { Chapter } from '../../../content/types.ts'
import { Conversation } from '../../components/Conversation.tsx'
import { useProgress } from '../../lib/progress-context.ts'

export function RolePlay({ chapter }: { chapter: Chapter }) {
  const { state, setStep } = useProgress()
  const [meeting, setMeeting] = useState(() => start(0))

  const answer = (said: string) => {
    const next = reply(meeting, said)
    setMeeting(next)
    if (next.done && !state.steps[chapter.id]?.roleplay?.done)
      setStep(chapter.id, 'roleplay', { done: true, position: 0 })
  }
  return (
    <Conversation
      chapter={chapter}
      log={meeting.log}
      hint={hint(meeting)}
      onSay={answer}
      result={meeting.done ? { title: 'You had a whole conversation in Finnish.', tips: wrapUp(meeting) } : undefined}
      again={{ label: 'Meet someone else', onClick: () => setMeeting(start((meeting.k + 1) % MEETINGS.length)) }}
      task={
        <>
          <p>{MEETINGS[meeting.k]!.task}</p>
          <p className="quiet">Use your own name and country, or make them up. What you type here isn't saved.</p>
        </>
      }
    />
  )
}
