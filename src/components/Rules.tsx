import type { GrammarTopic } from '../../content/types.ts'
import { Ending } from '../screens/bits.tsx'
import css from './Rules.module.css'

/** The rules of a grammar topic, each with examples. The same in the lesson and when looked up. */
export const Rules = ({ topic }: { topic: GrammarTopic }) => (
  <ul className={css.rules} aria-label="Rules">
    {topic.rules.map((rule) => (
      <li key={rule.text}>
        <p>{rule.text}</p>
        <ul>
          {rule.examples.map((e) => (
            <li key={e.fi}>
              <b>
                <Ending base={e.fi} ending={e.ending} />
              </b>
              <span>{e.en}</span>
            </li>
          ))}
        </ul>
      </li>
    ))}
  </ul>
)
