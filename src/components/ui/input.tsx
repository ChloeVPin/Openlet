import { forwardRef } from 'react'
import { Input as BaseInput, type InputProps as BaseInputProps } from '@base-ui/react/input'
import { cn } from '../../lib/cn'

/**
 * Base UI Input. Works with `<Field>` for label/error/hint wiring, or standalone.
 */
export type InputProps = BaseInputProps

const inputStyles =
  'h-11 w-full rounded-lg border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition-colors ' +
  'placeholder:text-subtle-foreground ' +
  'focus:border-ring focus:ring-2 focus:ring-ring/15 ' +
  'disabled:pointer-events-none disabled:opacity-50 ' +
  'aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15'

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = 'text', ...props },
  ref,
) {
  return (
    <BaseInput
      ref={ref}
      type={type}
      className={cn(inputStyles, className)}
      {...props}
    />
  )
})
