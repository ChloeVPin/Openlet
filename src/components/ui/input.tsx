import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

const box =
  'w-full rounded-control bg-paper px-3.5 text-base text-ink ring-1 ring-line outline-none ring-inset ' +
  'focus:ring-2 focus:ring-blue aria-invalid:ring-2 aria-invalid:ring-red pointer-coarse:text-[16px]'

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement> }) {
  return <input className={cn(box, 'h-11', className)} {...props} />
}

/** Grows with what is typed. */
export function TextArea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return (
    <textarea
      rows={1}
      className={cn(box, 'field-sizing-content min-h-11 resize-none py-[11px]', className)}
      {...props}
    />
  )
}

export function Field({
  label,
  optional,
  children,
}: {
  label: string
  optional?: boolean
  children: (id: string) => React.ReactNode
}) {
  const id = useId()
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-small font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-2"> (optional)</span>}
      </label>
      {children(id)}
    </div>
  )
}
