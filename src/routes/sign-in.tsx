import { createFileRoute, redirect } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'
import { returnTo } from '../lib/return-to.ts'
import { titled } from '../lib/title.ts'
import { SignIn } from '../screens/SignIn.tsx'

export const Route = createFileRoute('/sign-in')({
  validateSearch: (search): { returnTo?: string } =>
    search.returnTo === undefined ? {} : { returnTo: returnTo(search.returnTo) },
  // Also runs right after signing in, which is what leads back to the page someone came from.
  beforeLoad: ({ context, search }) => {
    if (context.signedIn) throw redirect({ to: returnTo(search.returnTo), replace: true })
  },
  head: () => titled('Sign in'),
  component: () => (
    <Main>
      <SignIn />
    </Main>
  ),
})
