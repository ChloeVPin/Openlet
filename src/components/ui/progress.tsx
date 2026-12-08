import { Progress as BaseProgress } from '@base-ui/react/progress'
import { cn } from '../../lib/cn'

export function Progress({
  value,
  className,
  barClassName,
}: {
  value: number
  className?: string
  barClassName?: string
}) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <BaseProgress.Root value={v} className={cn('h-1.5 w-full', className)}>
      <BaseProgress.Track className="h-full w-full overflow-hidden rounded-full bg-surface-muted">
        <BaseProgress.Indicator
          className={cn(
            'rounded-full bg-primary transition-[width] duration-300 ease-out',
            barClassName,
          )}
        />
      </BaseProgress.Track>
    </BaseProgress.Root>
  )
}
