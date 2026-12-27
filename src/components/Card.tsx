import type { ReactNode } from 'react'
import css from './Card.module.css'

/** `main` is the one thing to do on a page. `soft` is a note beside it. */
export const Card = ({ tone, children }: { tone: 'main' | 'soft'; children: ReactNode }) => (
  <section className={`${css.card} ${css[tone]}`}>{children}</section>
)
