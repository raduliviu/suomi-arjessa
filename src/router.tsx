import { createHashHistory, createRouter } from '@tanstack/react-router'
import { NotFound } from './components/NotFound.tsx'
import { preview } from './lib/preview.ts'
import { routeTree } from './routeTree.gen.ts'

/** What routes need to decide who may open them. The server checks every request itself. */
export interface RouterContext {
  signedIn: boolean
  /** May open the list of reports. */
  isOwner: boolean
}

export const router = createRouter({
  routeTree,
  context: { signedIn: false, isOwner: false },
  defaultNotFoundComponent: NotFound,
  scrollRestoration: true,
  // The preview is opened as a file, so its pages live after a #.
  ...(preview && { history: createHashHistory() }),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
