import { useState, type FormEvent } from 'react'
import { createFolder, updateFolder } from '../lib/actions'
import { LIMITS } from '../lib/limits'
import { notifyError } from './notice'
import { Button } from './ui/button'
import { Dialog } from './ui/dialog'
import { Field, Input, TextArea } from './ui/input'

/** Makes a folder, or renames the one it is given. */
export function FolderDialog({
  open,
  folder,
  onClose,
  onSaved,
}: {
  open: boolean
  folder?: { id: string; name: string; description: string }
  onClose: () => void
  onSaved: (id: string) => void
}) {
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const data = {
      name: String(form.get('name')),
      description: String(form.get('description')),
    }
    setBusy(true)
    try {
      if (folder) await updateFolder({ data: { ...data, folderId: folder.id } })
      onSaved(folder ? folder.id : (await createFolder({ data })).id)
    } catch (error) {
      notifyError(error)
    }
    setBusy(false)
  }

  return (
    <Dialog open={open} onClose={onClose} title={folder ? 'Edit folder' : 'New folder'}>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name">
          {(id) => (
            <Input
              id={id}
              name="name"
              required
              pattern=".*\S.*"
              maxLength={LIMITS.title}
              defaultValue={folder?.name}
              autoComplete="off"
            />
          )}
        </Field>
        <Field label="Description" optional>
          {(id) => (
            <TextArea
              id={id}
              name="description"
              maxLength={LIMITS.description}
              defaultValue={folder?.description}
            />
          )}
        </Field>
        <Button type="submit" disabled={busy} className="mt-2 justify-self-end">
          {folder ? 'Save' : 'Make folder'}
        </Button>
      </form>
    </Dialog>
  )
}
