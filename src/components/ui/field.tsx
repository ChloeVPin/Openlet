import type { ReactNode } from 'react'
import { Field as BaseField } from '@base-ui/react/field'
import { cn } from '../../lib/cn'

/**
 * Thin, product-shaped wrapper over Base UI Field.
 * Keeps the id/error/hint contract used across the app; new code can also use
 * the raw parts (`Field.Root`, `Field.Control`, ...) re-exported below.
 */
export function Field({
  id,
  label,
  error,
  hint,
  children,
  className,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
  className?: string
}) {
  const hintId = `${id}-hint`

  return (
    <BaseField.Root className={cn('space-y-1.5', className)}>
      <BaseField.Label htmlFor={id} className="block text-xs font-bold text-muted-foreground">
        {label}
      </BaseField.Label>
      {children}
      {error ? (
        <BaseField.Error
          id={`${id}-error`}
          match={true}
          className="text-xs font-semibold text-danger"
        >
          {error}
        </BaseField.Error>
      ) : hint ? (
        <BaseField.Description id={hintId} className="text-xs text-subtle-foreground">
          {hint}
        </BaseField.Description>
      ) : null}
    </BaseField.Root>
  )
}

/** a11y props for controls used outside Base UI Field.Control. */
export function fieldA11y(id: string, error?: string, hint?: string) {
  const describedBy = [error ? `${id}-error` : null, !error && hint ? `${id}-hint` : null]
    .filter(Boolean)
    .join(' ')
  return {
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': describedBy || undefined,
  }
}

export const FieldRoot = BaseField.Root
export const FieldLabel = BaseField.Label
export const FieldControl = BaseField.Control
export const FieldError = BaseField.Error
export const FieldDescription = BaseField.Description
