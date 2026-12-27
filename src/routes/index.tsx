import { createFileRoute, redirect } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'
import { Welcome } from '../screens/Welcome.tsx'

export const Route = createFileRoute('/')({
  beforeLoad: ({ context }) => {
    if (context.signedIn) throw redirect({ to: '/today' })
  },
  component: () => (
    <Main>
      <Welcome />
    </Main>
  ),
})
