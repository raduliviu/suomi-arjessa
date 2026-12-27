import type { ReactNode } from 'react'
import css from './Feedback.module.css'

/** What came of an answer. The words say it too, not only the colour. */
export const Feedback = ({
  tone,
  title,
  live,
  children,
}: {
  tone: 'good' | 'bad' | 'plain'
  title: string
  live?: boolean
  children?: ReactNode
}) => (
  <div className={css.feedback} role={live ? 'status' : undefined}>
    <b className={css[tone]}>{title}</b>
    {children}
  </div>
)
