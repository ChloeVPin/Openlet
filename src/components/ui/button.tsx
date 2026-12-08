import { forwardRef, type Ref } from 'react'
import { Button as BaseButton, type ButtonProps as BaseButtonProps } from '@base-ui/react/button'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

const base =
  'inline-flex items-center justify-center font-bold whitespace-nowrap transition-colors outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background ' +
  'disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-brand-hover',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-brand-soft/70',
  outline: 'border border-border bg-surface text-foreground hover:bg-background',
  ghost: 'text-muted-foreground hover:bg-background hover:text-foreground',
  danger: 'border border-danger/25 bg-surface text-danger hover:bg-danger/5',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-xs max-sm:h-11 max-sm:px-3.5',
  md: 'h-10 gap-2 rounded-lg px-4 text-sm max-sm:h-11',
  lg: 'h-11 gap-2 rounded-lg px-5 text-sm',
  icon: 'size-10 rounded-lg max-sm:size-11',
}

export interface ButtonProps extends BaseButtonProps {
  variant?: ButtonVariant
  size?: ButtonSize
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', ...props },
  ref,
) {
  return (
    <BaseButton
      ref={ref as Ref<HTMLElement>}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    />
  )
})
