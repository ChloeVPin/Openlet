import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full resize-y rounded-lg border border-input bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors',
        'placeholder:text-subtle-foreground',
        'focus:border-ring focus:ring-2 focus:ring-ring/15',
        'disabled:pointer-events-none disabled:opacity-50',
        'aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15',
        className,
      )}
      {...props}
    />
  )
})
