import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Icon } from './icons'
import { buttonClass } from './ui/button'

/** The screen for studying: a way out, how far along, the card, and what to press. */
export function StudyFrame({
  title,
  setId,
  progress,
  label,
  tools,
  grows = false,
  children,
}: {
  title: string
  /** Where the way out leads. Without it, to the library. */
  setId?: string
  /** From 0 to 1. */
  progress?: number
  label?: string
  tools?: ReactNode
  /** For a page longer than the window. Otherwise everything fits into it. */
  grows?: boolean
  children: ReactNode
}) {
  const way = { 'aria-label': 'Stop', className: buttonClass({ look: 'plain', size: 'icon' }) }
  return (
    <main
      className={`mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-4 sm:gap-6 sm:px-6 sm:pb-10 ${grows ? 'min-h-dvh' : 'h-dvh min-h-[480px]'}`}
    >
      <h1 className="sr-only">{title}</h1>
      <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 bg-page">
        {setId ? (
          <Link to="/set/$id" params={{ id: setId }} {...way}>
            <Icon name="close" />
          </Link>
        ) : (
          <Link to="/" {...way}>
            <Icon name="close" />
          </Link>
        )}
        {progress === undefined ? (
          <span className="flex-1" />
        ) : (
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuenow={Math.round(progress * 100)}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-blue" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
        {label && <span className="px-1 text-small text-ink-2 tabular-nums">{label}</span>}
        {tools}
      </header>
      {children}
    </main>
  )
}

/** What replaces the card when there is nothing more to do. */
export function StudyEnd({
  title,
  text,
  children,
}: {
  title: string
  text?: string
  children: ReactNode
}) {
  return (
    <div className="grid flex-1 place-items-center">
      <div className="grid justify-items-center gap-2 pb-16 text-center">
        <h2 className="text-title font-semibold tracking-[-0.01em] text-balance">{title}</h2>
        {text && <p className="text-balance text-ink-2">{text}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </div>
  )
}
