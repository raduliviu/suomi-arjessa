import type { ReactNode } from 'react'
import css from './Hero.module.css'

/** The blue top of a page, with its drawing standing on the counter. */
export const Hero = ({ scene, bar, children }: { scene: ReactNode; bar?: ReactNode; children: ReactNode }) => (
  <div className={css.hero}>
    {bar && <div className={css.bar}>{bar}</div>}
    <div className={css.inner}>
      <div className={css.text}>{children}</div>
      {scene}
    </div>
  </div>
)
