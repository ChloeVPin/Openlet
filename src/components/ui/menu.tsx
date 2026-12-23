import { Menu as Base } from '@base-ui/react/menu'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Icon, type IconName } from '../icons'
import { buttonClass } from './button'

/** A button that opens a short list of actions. Without `trigger` it is three dots. */
export function Menu({
  label,
  trigger,
  children,
}: {
  label: string
  trigger?: ReactNode
  children: ReactNode
}) {
  return (
    <Base.Root>
      <Base.Trigger
        aria-label={label}
        className={
          trigger
            ? 'grid size-10 place-items-center rounded-full pointer-coarse:size-11'
            : buttonClass({ look: 'plain', size: 'icon' }, 'data-popup-open:bg-shade')
        }
      >
        {trigger ?? <Icon name="more" />}
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner align="end" sideOffset={4} className="z-30">
          <Base.Popup className="fade min-w-52 rounded-panel bg-paper p-1.5 shadow-pop outline-none">
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}

export function MenuItem({
  icon,
  danger,
  onClick,
  href,
  children,
}: {
  icon: IconName
  danger?: boolean
  onClick?: () => void
  /** For downloads and other addresses the browser itself should open. */
  href?: string
  children: ReactNode
}) {
  return (
    <Base.Item
      onClick={onClick}
      {...(href ? { render: <a href={href} /> } : {})}
      className={cn(
        'flex h-10 items-center gap-3 rounded-control px-3 outline-none select-none data-highlighted:bg-page pointer-coarse:h-11',
        danger && 'text-red data-highlighted:bg-red-soft',
      )}
    >
      <Icon name={icon} />
      {children}
    </Base.Item>
  )
}
