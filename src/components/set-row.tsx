import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { coverStyle, splitCover } from '../lib/covers'
import type { SetSummary } from '../lib/data/sets'
import { Icon } from './icons'

export const count = (n: number, thing: string) =>
  `${n.toLocaleString('en')} ${thing}${n === 1 ? '' : 's'}`

export function CoverTile({ cover, className = 'size-11' }: { cover: string; className?: string }) {
  const { background, ink } = coverStyle(cover)
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-control ${className}`}
      style={{ background, color: ink }}
    >
      <Icon name={splitCover(cover).icon} className="size-[55%]" />
    </span>
  )
}

export function Rows({ children }: { children: ReactNode }) {
  return <ul className="rounded-panel bg-paper p-1.5">{children}</ul>
}

/** One set. The whole row opens it; the menu sits on top. */
export function SetRow({ set, menu }: { set: SetSummary; menu?: ReactNode }) {
  return (
    <li className="relative flex items-center rounded-control [content-visibility:auto] [contain-intrinsic-height:64px] hover:bg-page">
      <Link
        to="/set/$id"
        params={{ id: set.id }}
        className="flex min-w-0 flex-1 items-center gap-3.5 rounded-control p-2.5"
      >
        <CoverTile cover={set.cover} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{set.title}</span>
          <span className="block truncate text-small text-ink-2">
            {[count(set.cardCount, 'card'), set.subject, !set.isOwner && 'Made by someone else']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <span className="shrink-0 text-small tabular-nums">
          {set.due > 0 ? (
            <span className="font-semibold text-blue">{set.due.toLocaleString('en')} due</span>
          ) : (
            set.fresh > 0 && (
              <span className="text-ink-2">{set.fresh.toLocaleString('en')} new</span>
            )
          )}
        </span>
      </Link>
      {menu && <div className="mr-1.5">{menu}</div>}
    </li>
  )
}
