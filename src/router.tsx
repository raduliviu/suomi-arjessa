import { createHashHistory, createRouter } from '@tanstack/react-router'
import { Failed } from './components/Failed.tsx'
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
  defaultErrorComponent: Failed,
  defaultNotFoundComponent: NotFound,
  scrollRestoration: true,
  // The preview is opened as a file, so its pages live after a #.
  ...(preview && { history: createHashHistory() }),
})

/** Fetches the code of every page, so moving around keeps working if the connection drops. */
export async function fetchPages() {
  // One that fails is fetched again when it's opened.
  await Promise.allSettled(Object.values(router.routesById).map(async (r) => router.loadRouteChunk(r)))
}

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
