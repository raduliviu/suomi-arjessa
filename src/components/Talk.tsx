import type { Line } from '../../content/types.ts'
import { Listen } from '../screens/bits.tsx'
import css from './Talk.module.css'

/** A conversation in speech bubbles. */
export const Talk = ({
  lines,
  english,
  now,
  live,
}: {
  lines: (Pick<Line, 'who' | 'fi'> & { en?: string; silent?: boolean })[]
  english: boolean
  /** The line being spoken. */
  now?: number
  /** New lines are read aloud by screen readers. */
  live?: boolean
}) => (
  <ol className={css.talk} aria-live={live ? 'polite' : undefined}>
    {lines.map((l, i) => (
      <li key={i} className={`${l.who === 'you' ? css.you : ''} ${i === now ? css.now : ''}`}>
        <div>
          <b lang="fi">{l.fi}</b>
          {english && l.en && <span>{l.en}</span>}
        </div>
        {!l.silent && <Listen text={l.fi} />}
      </li>
    ))}
  </ol>
)
