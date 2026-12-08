import React, { type ReactNode, useState, useRef, useEffect } from 'react'
import {
  Outlet,
  createRootRoute,
  HeadContent,
  Scripts,
  useRouter,
  useLocation,
} from '@tanstack/react-router'
import { Search, Plus, LogIn, Upload, X, ChevronDown, Library, LogOut, Trash2 } from 'lucide-react'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import '../../app/globals.css'
import type { AuthUser } from '../router'
import { LogoMark } from '../components/logo'
import { Tooltip } from '../components/ui/tooltip'
import { ConfirmDialog } from '../components/confirm-dialog'

const siteUrl = process.env.VITE_SITE_URL ?? 'http://localhost:3000'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Openlet | Free study tools, open source forever' },
      // Open Graph
      { property: 'og:site_name', content: 'Openlet' },
      { property: 'og:title', content: 'Openlet | Free study tools, open source forever' },
      {
        property: 'og:description',
        content:
          'Master anything with free flashcards, practice tests, and study modes. No ads, no upgrade wall. Spaced repetition, AI generation, and more.',
      },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: `${siteUrl}/og-image.jpg` },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:url', content: siteUrl },
      // Twitter Card
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'Openlet | Free study tools, open source forever' },
      {
        name: 'twitter:description',
        content:
          'Master anything with free flashcards, practice tests, and study modes. No ads, no upgrade wall.',
      },
      {
        name: 'twitter:image',
        content: `${siteUrl}/og-image.jpg`,
      },
    ],
    links: [
      { rel: 'icon', href: '/icon.svg' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'canonical', href: `${siteUrl}/` },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap',
      },
    ],
  }),
  notFoundComponent: () => (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl font-extrabold tabular-nums text-subtle-foreground">404</p>
      <h1 className="mt-4 text-xl font-extrabold text-foreground">Page not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This set doesn&apos;t exist or may have been removed.
      </p>
      <a
        href="/dashboard"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-brand-hover"
      >
        Go to library
      </a>
    </div>
  ),
  loader: async () => {
    const { getSession } = await import('../../src/lib/auth/actions')
    const user = await getSession()
    return { user: user as AuthUser | null }
  },
  component: RootComponent,
})

function SearchBar() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<
    { id: string; title: string; description: string | null }[]
  >([])
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setOpen(false)
      return
    }
    const t = setTimeout(() => {
      fetch(`/api/sets/search?q=${encodeURIComponent(query)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setResults(d.results)
            setOpen(d.results.length > 0)
          }
        })
    }, 150)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div ref={ref} className="relative w-full max-w-xl">
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground"
        aria-hidden
      />
      <input
        type="text"
        placeholder="Search your sets"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="h-10 w-full rounded-full border-0 bg-background pl-10 pr-10 text-sm font-medium text-foreground outline-none ring-1 ring-transparent transition placeholder:text-subtle-foreground focus:bg-surface focus:ring-ring/30"
      />
      {query && (
        <Tooltip label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => setQuery('')}
            className="inline-flex size-8 items-center justify-center text-subtle-foreground hover:text-foreground"
            aria-label="Clear"
          >
            <X className="size-3.5" />
          </button>
        </Tooltip>
      )}
      {open && (
        <div className="absolute left-0 right-0 top-12 z-50 max-h-80 overflow-hidden rounded-xl border border-border bg-surface-raised shadow-pop">
          <div className="max-h-80 overflow-y-auto">
            {results.map((set) => (
              <a
                key={set.id}
                href={`/set/${set.id}`}
                onClick={() => {
                  setOpen(false)
                  setQuery('')
                }}
                className="block px-4 py-2.5 hover:bg-background"
              >
                <p className="text-sm font-bold text-foreground">{set.title}</p>
                {set.description && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {set.description}
                  </p>
                )}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

const menuItem =
  'flex min-h-10 w-full cursor-default items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-foreground outline-none select-none data-[highlighted]:bg-background'

function Nav({ user }: { user: AuthUser | null }) {
  const router = useRouter()
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleSignOut() {
    const { signout } = await import('../../src/lib/auth/actions')
    await signout()
    router.invalidate()
    router.navigate({ to: '/' })
  }

  async function handleDeleteAccount() {
    setIsDeleting(true)
    setDeleteError(null)
    try {
      const { deleteAccount } = await import('../../src/lib/auth/actions')
      const res = await deleteAccount()
      if (res?.ok) {
        setDeleteConfirmOpen(false)
        router.invalidate()
        router.navigate({ to: '/' })
      } else {
        setDeleteError('Failed to delete account. Please try again.')
      }
    } catch (err: any) {
      setDeleteError(err.message || 'An error occurred during account deletion.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface max-sm:shadow-sm">
      <nav
        suppressHydrationWarning
        aria-label="Main navigation"
        className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6"
      >
        <a
          href={user ? '/dashboard' : '/'}
          className="flex shrink-0 items-center gap-2 text-[15px] font-bold tracking-tight text-foreground no-underline"
        >
          <LogoMark size={28} />
          <span className="hidden sm:inline">Openlet</span>
        </a>

        {user && (
          <div className="hidden min-w-0 flex-1 justify-center md:flex">
            <SearchBar />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1">
          {user ? (
            <>
              <BaseMenu.Root>
                <BaseMenu.Trigger
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-bold text-foreground shadow-sm transition hover:bg-background data-[popup-open]:bg-background"
                  aria-label="User menu"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-primary">
                    {user.name
                      ? user.name[0].toUpperCase()
                      : user.email
                        ? user.email[0].toUpperCase()
                        : 'U'}
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {user.name || user.email}
                  </span>
                  <ChevronDown className="size-4 text-subtle-foreground transition-transform duration-200 data-[popup-open]:rotate-180" />
                </BaseMenu.Trigger>

                <BaseMenu.Portal>
                  <BaseMenu.Positioner sideOffset={8} align="end" className="z-[200]">
                    <BaseMenu.Popup
                      data-slot="popup"
                      className="popup-motion min-w-56 origin-top-right rounded-xl border border-border bg-surface-raised p-1 shadow-pop outline-none"
                    >
                      <div className="border-b border-border px-3 py-2.5">
                        <p className="text-xs font-semibold text-subtle-foreground">Signed in as</p>
                        <p className="truncate text-sm font-bold text-foreground">{user.email}</p>
                      </div>

                      <BaseMenu.Item render={<a href="/dashboard" />} className={menuItem}>
                        <Library className="size-4 text-muted-foreground" /> Your library
                      </BaseMenu.Item>

                      <BaseMenu.Separator className="my-1 h-px bg-border" />
                      <BaseMenu.GroupLabel className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-subtle-foreground">
                        Create
                      </BaseMenu.GroupLabel>

                      <BaseMenu.Item render={<a href="/create" />} className={menuItem}>
                        <Plus className="size-4 text-primary" /> Create set
                      </BaseMenu.Item>
                      <BaseMenu.Item render={<a href="/import" />} className={menuItem}>
                        <Upload className="size-4 text-muted-foreground" /> Import set
                      </BaseMenu.Item>

                      <BaseMenu.Separator className="my-1 h-px bg-border" />

                      <BaseMenu.Item onClick={handleSignOut} className={menuItem}>
                        <LogOut className="size-4 text-muted-foreground" /> Sign out
                      </BaseMenu.Item>
                      <BaseMenu.Item
                        onClick={() => setDeleteConfirmOpen(true)}
                        className={`${menuItem} text-danger data-[highlighted]:bg-danger/5`}
                      >
                        <Trash2 className="size-4" /> Delete account
                      </BaseMenu.Item>
                    </BaseMenu.Popup>
                  </BaseMenu.Positioner>
                </BaseMenu.Portal>
              </BaseMenu.Root>

              <ConfirmDialog
                open={deleteConfirmOpen}
                title="Delete Account"
                description={
                  deleteError ||
                  'Are you absolutely sure you want to delete your account? This action is permanent and all your created flashcard sets, classes, folders, and study history will be deleted forever.'
                }
                confirmLabel={isDeleting ? 'Deleting...' : 'Permanently Delete'}
                cancelLabel="Cancel"
                danger
                loading={isDeleting}
                onConfirm={handleDeleteAccount}
                onCancel={() => {
                  setDeleteConfirmOpen(false)
                  setDeleteError(null)
                }}
              />
            </>
          ) : (
            <>
              <a
                href="/signin"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
              >
                <LogIn className="size-4" /> Log in
              </a>
              <a
                href="/signin"
                className="rounded-lg bg-primary px-3.5 py-2 text-sm font-bold text-primary-foreground hover:bg-brand-hover"
              >
                Get started
              </a>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 sm:flex-row sm:justify-between sm:px-6">
        <span className="text-xs text-subtle-foreground">
          &copy; {new Date().getFullYear()} Openlet
        </span>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-semibold text-subtle-foreground">
          <a href="/legal/terms" className="hover:text-foreground">
            Terms
          </a>
          <a href="/legal/privacy" className="hover:text-foreground">
            Privacy
          </a>
          <a href="https://github.com/chloevpin/openlet" className="hover:text-foreground">
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  )
}

function RootComponent() {
  const { user } = Route.useLoaderData()
  const location = useLocation()
  const isLanding = location.pathname === '/'
  const isStudy = /\/set\/[^/]+\/(flashcards|learn|write|test|match)/.test(location.pathname)

  return (
    <RootDocument>
      {isLanding || isStudy ? null : <Nav user={user} />}
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      {isLanding || isStudy ? null : <Footer />}
    </RootDocument>
  )
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col bg-surface font-sans text-foreground antialiased">
        <ErrorBoundary fallback={<ErrorFallback />}>
          {children}
          <Scripts />
        </ErrorBoundary>
      </body>
    </html>
  )
}

class ErrorBoundary extends React.Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

function ErrorFallback() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="text-5xl font-extrabold text-danger">!</p>
      <h1 className="mt-4 text-xl font-extrabold text-foreground">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">Try refreshing the page.</p>
      <a
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-brand-hover"
      >
        Go home
      </a>
    </div>
  )
}
