import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'

export const Route = createFileRoute('/')({
  beforeLoad: ({ context }) => {
    if (context.signedIn) throw redirect({ to: '/today' })
  },
  component: () => (
    <Main>
      <div className="page">
        <h1>Learn Finnish for everyday moments</h1>
        <Link to="/chapters/$chapterId/$stepId" params={{ chapterId: 'cafe', stepId: 'listen' }}>
          Try the café
        </Link>
      </div>
    </Main>
  ),
})
