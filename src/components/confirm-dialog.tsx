import { useRef } from 'react'
import { Button } from './ui/button'
import { Dialog } from './ui/dialog'

/**
 * Confirmation prompt for destructive actions, built on the shared Dialog
 * (Base UI) instead of a second bespoke modal implementation.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger,
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={description}
      size="sm"
      sheetOnMobile={false}
      role="alertdialog"
      initialFocusRef={cancelRef}
      footer={
        <>
          <Button
            ref={cancelRef}
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
            className={
              danger
                ? 'border-transparent bg-danger text-white hover:bg-danger/90'
                : undefined
            }
          >
            {loading ? 'Working…' : confirmLabel}
          </Button>
        </>
      }
    />
  )
}
