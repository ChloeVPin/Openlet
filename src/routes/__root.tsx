import { createRootRouteWithContext, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Notice } from '../components/notice'
import { getUser } from '../lib/session'
import type { RouterContext } from '../router'
import styles from '../styles.css?url'

// Signing in and out loads a new page, so in the browser one answer lasts.
let remembered: RouterContext | undefined

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async () => {
    if (typeof document === 'undefined') return { user: await getUser() }
    return (remembered ??= { user: await getUser() })
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: 'Openlet' },
      { name: 'description', content: 'Flashcards that come back just before you forget them.' },
      { name: 'theme-color', content: '#f5f5f5' },
    ],
    links: [
      { rel: 'stylesheet', href: styles },
      { rel: 'icon', href: '/icon.svg' },
      { rel: 'apple-touch-icon', href: '/android-chrome-192x192.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
    ],
  }),
  shellComponent: Shell,
  component: () => (
    <>
      <Outlet />
      <Notice />
    </>
  ),
})

function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
