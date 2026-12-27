import type { ReactNode } from 'react'

/** The part of the page that changes. Focus moves here when the page does. */
export const Main = ({ children }: { children: ReactNode }) => (
  <main id="main" tabIndex={-1}>
    {children}
  </main>
)
