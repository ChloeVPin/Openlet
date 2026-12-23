import { createRouter } from '@tanstack/react-router'
import { getGlobalStartContext } from '@tanstack/react-start'
import { ErrorPage, NotFoundPage } from './components/page'
import type { SessionUser } from './lib/server/user'
import { routeTree } from './routeTree.gen'

export type RouterContext = { user: SessionUser | null }

export function getRouter() {
  return createRouter({
    routeTree,
    context: { user: null } as RouterContext,
    scrollRestoration: true,
    defaultPreload: 'intent',
    // Due cards change by the minute: never show a list from an earlier visit.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
    ssr: { nonce: requestNonce() },
  })
}

function requestNonce() {
  try {
    return getGlobalStartContext()?.nonce
  } catch {
    // Start also makes routers outside a request, to follow a redirect.
    return undefined
  }
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
