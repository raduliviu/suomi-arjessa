import { createRootRouteWithContext, HeadContent, Outlet, useRouter, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Main } from '../components/Main.tsx'
import { NotFound } from '../components/NotFound.tsx'
import { useProgress } from '../lib/progress-context.ts'
import { hush } from '../lib/speech.ts'
import { titled } from '../lib/title.ts'
import type { RouterContext } from '../router.tsx'

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => titled(),
  component: Root,
  notFoundComponent: () => (
    <Main>
      <NotFound />
    </Main>
  ),
})

function Root() {
  const router = useRouter()
  const { state, status, left } = useProgress()
  const missing = useRouterState({ select: (s) => s.matches.some((m) => m.status === 'notFound' || m._notFound) })
  useEffect(() => {
    const leave = router.subscribe('onBeforeNavigate', (e) => {
      if (e.pathChanged) hush()
    })
    // Not on the first page, and not when the page has put the cursor somewhere useful itself.
    const arrive = router.subscribe('onRendered', (e) => {
      const main = document.getElementById('main')
      if (e.fromLocation && e.pathChanged && !main?.contains(document.activeElement))
        main?.focus({ preventScroll: true })
    })
    return () => {
      leave()
      arrive()
    }
  }, [router])
  return (
    <>
      {/* A page that isn't found has no title of its own. */}
      {missing ? <title>Not found · Suomi arjessa</title> : <HeadContent />}
      {status === 'retrying' && (
        <p className="notice" role="status">
          Not saved yet. Keep going, I'll keep trying.
        </p>
      )}
      {status === 'refused' && (
        <p className="notice" role="status">
          Something couldn't be saved. Reload the page to see what was.
        </p>
      )}
      {left && (
        <p className="notice" role="status">
          {left === 'retry'
            ? "Your progress from this browser isn't in your account yet. I'll keep trying."
            : "Your progress from this browser couldn't be added. It's still saved here."}
        </p>
      )}
      {/* Pages remember where you are. That must not carry over to someone else. */}
      <Outlet key={state.user?.id ?? 'guest'} />
    </>
  )
}
