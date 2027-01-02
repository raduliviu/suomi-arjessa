import { useState } from 'react'
import type { Chapter } from '../../../content/types.ts'
import { Rules } from '../../components/Rules.tsx'
import { Ending, FlagButton } from '../../screens/bits.tsx'
import css from './PatternPractice.module.css'

/** Pick a person and watch the verb change. */
export function PatternPractice({ chapter }: { chapter: Chapter }) {
  const topic = chapter.grammar[0]!
  const people = topic.rules[0]!.examples
  const [i, setI] = useState(0)
  const { fi, ending } = people[i]!
  return (
    <>
      <p>
        The verb changes with the person. Choose who is from Canada. <i lang="fi">Kanadasta</i> means "from Canada".
      </p>
      <div className={css.people}>
        <p className="big" aria-live="polite">
          <Ending base={fi} ending={ending} after="Kanadasta" />
        </p>
        <div className="row chips">
          {people.map((p, k) => (
            <button key={p.fi} aria-pressed={k === i} onClick={() => setI(k)}>
              {p.en}
            </button>
          ))}
        </div>
        <FlagButton key={i} text={`${fi}${ending ?? ''} Kanadasta`} />
      </div>
      <section>
        <h2>The forms</h2>
        <Rules topic={topic} />
      </section>
    </>
  )
}
