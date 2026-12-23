import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Button } from './ui/button'
import { Icon } from './icons'

/** Short words are set large. Long ones step down until they fit, then scroll. */
function sizeFor(text: string) {
  if (text.length <= 24) return 'text-word font-semibold tracking-[-0.02em]'
  if (text.length <= 80) return 'text-phrase font-semibold tracking-[-0.015em]'
  if (text.length <= 180) return 'text-title'
  return 'text-large text-left'
}

export function CardText({ children, className }: { children: string; className?: string }) {
  return (
    <p
      dir="auto"
      className={cn(
        'max-w-full text-center wrap-anywhere whitespace-pre-line',
        sizeFor(children),
        className,
      )}
    >
      {children}
    </p>
  )
}

/** The paper: one side of a card, here or in the library's pile. */
export const paper = 'rounded-card bg-paper shadow-card'

function Side({
  children,
  hidden,
  back,
}: {
  children: ReactNode
  hidden: boolean
  back?: boolean
}) {
  return (
    <div
      aria-hidden={hidden}
      inert={hidden}
      className={cn(paper, 'absolute inset-0 pt-16', back && 'transform-[rotateY(180deg)]')}
    >
      <div className="flex h-full overflow-y-auto px-6 pb-16 sm:px-14">
        {/* Auto margins center short text and still let long text start at the top. */}
        <div className="m-auto grid max-w-full justify-items-center gap-5">{children}</div>
      </div>
    </div>
  )
}

/**
 * The card. Its back repeats the front, small, so the answer never stands alone.
 * Give it a new `key` for each card: it then starts face up instead of turning back.
 */
export function Flashcard({
  front,
  back,
  turned,
  onTurn,
  note,
  tools,
}: {
  front: string
  back: string
  turned: boolean
  onTurn?: () => void
  /** Small text in the corner, like the set a card comes from. */
  note?: string
  tools?: ReactNode
}) {
  return (
    <div className="relative min-h-64 flex-1 perspective-[2000px]">
      {/* A click anywhere turns it. The button below does the same for the keyboard. */}
      <div
        data-turned={turned || undefined}
        onClick={onTurn}
        className={cn('turn absolute inset-0', onTurn && 'cursor-pointer')}
      >
        <Side hidden={turned}>
          <CardText>{front}</CardText>
        </Side>
        <Side hidden={!turned} back>
          <p
            dir="auto"
            className="line-clamp-3 max-w-full text-center text-large text-ink-2 wrap-anywhere"
          >
            {front}
          </p>
          <CardText className="font-normal">{back || 'No definition yet'}</CardText>
        </Side>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-16 items-center justify-between gap-4 pr-4 pl-7">
        <span className="truncate text-small text-ink-2">{note}</span>
        <span className="pointer-events-auto flex shrink-0">{tools}</span>
      </div>
    </div>
  )
}

export function StarButton({ isStarred, onClick }: { isStarred: boolean; onClick: () => void }) {
  return (
    <Button
      look="plain"
      size="icon"
      aria-label="Star"
      aria-pressed={isStarred}
      onClick={onClick}
      className={isStarred ? 'text-blue hover:text-blue-deep' : ''}
    >
      <Icon name="star" filled={isStarred} />
    </Button>
  )
}

/** Reads a side aloud with the browser's own voice. */
export function SpeakButton({ text }: { text: string }) {
  return (
    <Button
      look="plain"
      size="icon"
      aria-label="Listen"
      onClick={() => {
        window.speechSynthesis?.cancel()
        window.speechSynthesis?.speak(new SpeechSynthesisUtterance(text))
      }}
    >
      <Icon name="speaker" />
    </Button>
  )
}
