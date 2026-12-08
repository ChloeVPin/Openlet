import type { ReactElement } from 'react'
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { cn } from '../../lib/cn'

type Side = 'top' | 'bottom' | 'left' | 'right'

/**
 * Compact tooltip for icon-only controls, built on Base UI Tooltip.
 * Shows on hover/focus after a short delay; Esc / blur / leave hides.
 */
export function Tooltip({
  label,
  side = 'bottom',
  children,
  delayMs = 260,
  className,
}: {
  label: string
  side?: Side
  children: ReactElement
  delayMs?: number
  className?: string
}) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} delay={delayMs} className={className} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side={side} sideOffset={7} className="z-[300]">
          <BaseTooltip.Popup
            data-slot="popup"
            className={cn(
              'popup-motion select-none whitespace-nowrap rounded-[10px] px-[10px] py-[6px]',
              'bg-foreground text-[11px] font-semibold leading-none tracking-[-0.01em] text-background',
              'shadow-pop',
            )}
          >
            {label}
            <BaseTooltip.Arrow className="size-2 rotate-45 bg-foreground" />
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  )
}
