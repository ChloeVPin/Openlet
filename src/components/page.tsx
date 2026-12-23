import { createLink, Link, useRouteContext } from '@tanstack/react-router'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { deleteAccount, signOut } from '../lib/session'
import { Avatar } from './avatar'
import { Icon } from './icons'
import { notifyError } from './notice'
import { Button, buttonClass } from './ui/button'
import { Confirm } from './ui/dialog'
import { Menu, MenuItem } from './ui/menu'

export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={cn('shrink-0', className)}>
      <rect width="32" height="32" rx="8" className="fill-blue" />
      <circle cx="16" cy="16" r="7.5" strokeWidth="4" className="stroke-paper" />
    </svg>
  )
}

/** Every page except studying: the bar on top and one column below. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <>
      <TopBar />
      <main className={cn('mx-auto w-full max-w-3xl px-4 pt-4 pb-24 sm:px-6 sm:pt-8', className)}>
        {children}
      </main>
    </>
  )
}

function TopBar() {
  const { user } = useRouteContext({ from: '__root__' })
  return (
    <header className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
      <Link to="/" className="flex items-center gap-2.5 rounded-control font-semibold">
        <LogoMark />
        Openlet
      </Link>
      {user ? (
        <div className="flex items-center gap-2">
          <Link to="/create" className={buttonClass({ look: 'plain' })}>
            <Icon name="plus" />
            New set
          </Link>
          <AccountMenu user={user} />
        </div>
      ) : (
        <Link to="/signin" className={buttonClass({ look: 'plain' })}>
          Sign in
        </Link>
      )}
    </header>
  )
}

function AccountMenu({ user }: { user: { id: string; name: string; email: string } }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  // A full page load, so nothing of this account stays in memory.
  const leave = () => window.location.assign('/signin')

  async function remove() {
    setBusy(true)
    try {
      const { signInDeleted } = await deleteAccount()
      window.location.assign(signInDeleted ? '/signin' : '/signin?notice=sign-in-kept')
    } catch (error) {
      notifyError(error)
      setBusy(false)
      setAsking(false)
    }
  }

  return (
    <>
      <Menu label="Account" trigger={<Avatar id={user.id} />}>
        <p className="max-w-64 truncate px-3 py-2 text-small text-ink-2">{user.email}</p>
        <MenuItem icon="signOut" onClick={() => signOut().then(leave, notifyError)}>
          Sign out
        </MenuItem>
        <MenuItem icon="trash" danger onClick={() => setAsking(true)}>
          Delete account
        </MenuItem>
      </Menu>
      <Confirm
        open={asking}
        title="Delete your account?"
        text="Your sets, folders and everything you have learned are deleted at once. This cannot be undone."
        action="Delete account"
        busy={busy}
        onConfirm={remove}
        onClose={() => setAsking(false)}
      />
    </>
  )
}

export const BackLink = createLink(({ children, ...props }: ComponentProps<'a'>) => (
  <a
    {...props}
    className="-ml-1 inline-flex items-center gap-1.5 rounded-control pr-1 text-ink-2 hover:text-ink pointer-coarse:h-11"
  >
    <Icon name="back" />
    {children}
  </a>
))

/** A message on an otherwise empty page. */
export function Message({
  title,
  text,
  children,
}: {
  title: string
  text?: string
  children?: ReactNode
}) {
  return (
    <div className="mx-auto grid max-w-sm justify-items-center gap-2 py-16 text-center">
      <h1 className="text-large font-semibold text-balance">{title}</h1>
      {text && <p className="text-balance text-ink-2">{text}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  )
}

export function NotFoundPage() {
  return (
    <Page>
      <Message title="There’s nothing here" text="It may have been deleted, or made private.">
        <Link to="/" className={buttonClass()}>
          Go to your library
        </Link>
      </Message>
    </Page>
  )
}

export function ErrorPage({ error }: { error: unknown }) {
  return (
    <main className="px-4 pt-24">
      <Message title="That didn’t work" text={error instanceof Error ? error.message : undefined}>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </Message>
    </main>
  )
}
