import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

const LOOKS = {
  primary: 'bg-blue text-paper hover:bg-blue-deep',
  quiet: 'bg-paper text-ink hover:bg-shade',
  plain: 'text-ink-2 hover:bg-shade hover:text-ink',
  danger: 'bg-red text-paper hover:bg-red-deep',
}

const SIZES = {
  medium: 'h-10 rounded-control px-4 pointer-coarse:h-11',
  large: 'h-14 rounded-panel px-8',
  icon: 'size-10 rounded-control pointer-coarse:size-11',
}

type Look = { look?: keyof typeof LOOKS; size?: keyof typeof SIZES }

/** The looks as classes, for links that act as buttons. */
export function buttonClass({ look = 'primary', size = 'medium' }: Look = {}, extra?: string) {
  return cn(
    'inline-flex shrink-0 items-center justify-center gap-2 font-semibold whitespace-nowrap',
    'transition-colors duration-100 select-none disabled:opacity-50',
    LOOKS[look],
    SIZES[size],
    extra,
  )
}

export function Button({
  look,
  size,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & Look & { ref?: React.Ref<HTMLButtonElement> }) {
  return <button type={type} className={buttonClass({ look, size }, className)} {...props} />
}
