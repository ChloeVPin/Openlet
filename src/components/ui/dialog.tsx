import type { ReactNode, RefObject } from 'react'
import { X } from 'lucide-react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { cn } from '../../lib/cn'

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'sheet'

const sizeClass: Record<DialogSize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-xl lg:max-w-2xl',
  xl: 'sm:max-w-xl lg:max-w-3xl xl:max-w-4xl',
  sheet: 'sm:max-w-lg',
}

/**
 * Modal / bottom-sheet built on Base UI Dialog.
 * Base UI handles focus trap, scroll lock, Escape, backdrop dismiss and
 * return-focus; this wrapper only maps the product API onto it.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  /** Mobile-first bottom sheet (default). Use false for always-centered. */
  sheetOnMobile = true,
  dismissible = true,
  initialFocusRef,
  className,
  bodyClassName,
  showClose = true,
  role = 'dialog',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: DialogSize
  sheetOnMobile?: boolean
  dismissible?: boolean
  initialFocusRef?: RefObject<HTMLElement | null>
  className?: string
  bodyClassName?: string
  showClose?: boolean
  role?: 'dialog' | 'alertdialog'
}) {
  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (nextOpen) return
        if (!dismissible) {
          details.cancel()
          return
        }
        onClose()
      }}
      disablePointerDismissal={!dismissible}
      modal
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className={cn(
            'fixed inset-0 z-[99] bg-foreground/40 backdrop-blur-[1px]',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <BaseDialog.Popup
          data-slot="popup"
          role={role}
          initialFocus={initialFocusRef ?? undefined}
          className={cn(
            'fixed z-[100] flex h-fit max-h-[min(92dvh,720px)] flex-col overflow-hidden border border-border bg-surface-raised shadow-pop outline-none',
            'transition-[opacity,transform] duration-200 ease-out',
            'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            // Centered by default.
            'inset-0 m-auto w-[calc(100%-2rem)] rounded-3xl',
            // Mobile sheet unless disabled.
            sheetOnMobile &&
              'max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:m-0 max-sm:h-auto max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-3xl max-sm:border-x-0 max-sm:border-b-0',
            sizeClass[size],
            className,
          )}
        >
          {sheetOnMobile ? (
            <div className="flex shrink-0 justify-center pt-2 sm:hidden" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-border-strong" />
            </div>
          ) : null}

          <div className="flex shrink-0 items-start gap-3 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="min-w-0 flex-1">
              <BaseDialog.Title className="text-lg font-bold text-foreground sm:text-xl">
                {title}
              </BaseDialog.Title>
              {description ? (
                <BaseDialog.Description className="mt-0.5 text-sm text-muted-foreground sm:mt-1">
                  {description}
                </BaseDialog.Description>
              ) : null}
            </div>
            {showClose ? (
              <BaseDialog.Close
                disabled={!dismissible}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-background hover:text-foreground sm:size-10"
                aria-label="Close"
              >
                <X className="size-5" />
              </BaseDialog.Close>
            ) : null}
          </div>

          {children != null && children !== false ? (
            <div
              className={cn(
                'min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5',
                bodyClassName,
              )}
            >
              {children}
            </div>
          ) : null}

          {footer ? (
            <div
              className={cn(
                'flex shrink-0 flex-col-reverse gap-2 border-t border-border px-4 py-3.5',
                'sm:flex-row sm:justify-end sm:px-6 sm:py-4',
                'pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-4',
              )}
            >
              {footer}
            </div>
          ) : null}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
