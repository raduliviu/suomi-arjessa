import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'

/** Pages with the menu. Adds nothing to the address. */
export const Route = createFileRoute('/_menu')({
  component: () => (
    <>
      <nav>
        <Link to="/today">Today</Link> <Link to="/path">Path</Link> <Link to="/words">Words</Link>
      </nav>
      <Main>
        <Outlet />
      </Main>
    </>
  ),
})
