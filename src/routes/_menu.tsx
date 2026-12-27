import { createFileRoute, Outlet } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'
import { Menu } from '../components/Menu.tsx'

/** Pages with the menu. Adds nothing to the address. */
export const Route = createFileRoute('/_menu')({
  component: () => (
    <>
      <Menu />
      <Main>
        <Outlet />
      </Main>
    </>
  ),
})
