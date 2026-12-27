import { createRootRouteWithContext, HeadContent, Outlet, useRouter } from '@tanstack/react-router'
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
  const { status } = useProgress()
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
      <HeadContent />
      {status === 'retrying' && (
        <p className="notice" role="status">
          Not saved yet. Keep going, I'll keep trying.
        </p>
      )}
      <Outlet />
    </>
  )
}
