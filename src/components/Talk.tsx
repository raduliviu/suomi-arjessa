import type { Line } from '../../content/types.ts'
import css from './Talk.module.css'

/** A conversation in speech bubbles. */
export const Talk = ({
  lines,
  english,
  live,
}: {
  lines: (Pick<Line, 'who' | 'fi'> & { en?: string })[]
  english: boolean
  /** New lines are read aloud by screen readers. */
  live?: boolean
}) => (
  <ol className={css.talk} aria-live={live ? 'polite' : undefined}>
    {lines.map((l, i) => (
      <li key={i} className={l.who === 'you' ? css.you : ''}>
        <div>
          <b lang="fi">{l.fi}</b>
          {english && l.en && <span>{l.en}</span>}
        </div>
      </li>
    ))}
  </ol>
)
