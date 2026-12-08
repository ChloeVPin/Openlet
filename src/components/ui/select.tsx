import { ChevronDown, Check } from 'lucide-react'
import { Select as BaseSelect } from '@base-ui/react/select'
import { cn } from '../../lib/cn'

interface Option {
  value: string
  label: string
}

interface SelectProps {
  id?: string
  name?: string
  defaultValue?: string
  value?: string
  onChange?: (value: string) => void
  options: Option[]
  className?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/**
 * Styled single-select built on Base UI Select.
 * Renders a hidden native input so forms keep working with `name`.
 */
export function DropdownSelect({
  id,
  name,
  defaultValue,
  value,
  onChange,
  options,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedby,
}: SelectProps) {
  return (
    <BaseSelect.Root
      id={id}
      name={name}
      items={options}
      value={value}
      defaultValue={defaultValue ?? (value === undefined ? options[0]?.value : undefined)}
      onValueChange={(next) => onChange?.(next as string)}
    >
      <BaseSelect.Trigger
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedby}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-input bg-surface px-3.5 text-sm text-foreground outline-none transition-colors',
          'hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/15',
          'data-[popup-open]:border-ring data-[popup-open]:ring-2 data-[popup-open]:ring-ring/15',
          'aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15',
          'disabled:pointer-events-none disabled:opacity-50',
          className,
        )}
      >
        <BaseSelect.Value className="truncate text-left" />
        <BaseSelect.Icon className="shrink-0 text-subtle-foreground transition-transform duration-200 data-[popup-open]:rotate-180 data-[popup-open]:text-primary">
          <ChevronDown className="size-4" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>

      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={6} className="z-[200]">
          <BaseSelect.Popup
            data-slot="popup"
            className={cn(
              'popup-motion max-h-[min(20rem,var(--available-height))] min-w-[var(--anchor-width)] overflow-y-auto',
              'rounded-xl border border-border bg-surface-raised p-1 shadow-pop outline-none',
            )}
          >
            <BaseSelect.List>
              {options.map((opt) => (
                <BaseSelect.Item
                  key={opt.value}
                  value={opt.value}
                  className={cn(
                    'flex min-h-9 w-full cursor-default items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm font-semibold outline-none',
                    'data-[highlighted]:bg-background data-[highlighted]:text-foreground',
                    'data-[selected]:text-primary',
                  )}
                >
                  <BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator>
                    <Check className="size-3.5" />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
