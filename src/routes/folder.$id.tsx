import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { FolderDialog } from '../components/folder-dialog'
import { Icon } from '../components/icons'
import { notifyError } from '../components/notice'
import { BackLink, Message, Page } from '../components/page'
import { CheckDialog } from '../components/set-dialogs'
import { Rows, SetRow } from '../components/set-row'
import { Button } from '../components/ui/button'
import { Confirm } from '../components/ui/dialog'
import { Menu, MenuItem } from '../components/ui/menu'
import { deleteFolder, getFolder, setInFolder } from '../lib/actions'
import { requireUser } from '../lib/session'

export const Route = createFileRoute('/folder/$id')({
  beforeLoad: requireUser,
  loader: ({ params }) => getFolder({ data: params.id }),
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.folder.name ?? 'Folder'} · Openlet` }],
  }),
  component: Folder,
})

function Folder() {
  const { folder, sets, ownSets } = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const [open, setOpen] = useState<'edit' | 'sets' | 'delete'>()
  const [busy, setBusy] = useState(false)
  const close = () => setOpen(undefined)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      await router.invalidate()
    } catch (error) {
      notifyError(error)
    }
    setBusy(false)
  }

  return (
    <Page>
      <div className="flex items-center justify-between gap-4">
        <BackLink to="/" search={{ tab: 'folders' }}>
          Folders
        </BackLink>
        <div className="flex items-center gap-1">
          {sets.length > 0 && (
            <Button look="plain" onClick={() => setOpen('sets')}>
              <Icon name="plus" />
              Sets
            </Button>
          )}
          <Menu label="More">
            <MenuItem icon="edit" onClick={() => setOpen('edit')}>
              Edit
            </MenuItem>
            <MenuItem icon="trash" danger onClick={() => setOpen('delete')}>
              Delete
            </MenuItem>
          </Menu>
        </div>
      </div>
      <header className="mt-4 mb-8">
        <h1 className="text-title font-semibold tracking-[-0.01em] wrap-anywhere">{folder.name}</h1>
        {folder.description && (
          <p className="max-w-prose wrap-anywhere whitespace-pre-line text-ink-2">
            {folder.description}
          </p>
        )}
      </header>

      {sets.length > 0 ? (
        <Rows>
          {sets.map((set) => (
            <SetRow key={set.id} set={set} />
          ))}
        </Rows>
      ) : (
        <Message title="No sets in this folder">
          <Button onClick={() => setOpen('sets')}>Add sets</Button>
        </Message>
      )}

      <CheckDialog
        open={open === 'sets'}
        title="Sets in this folder"
        empty="You have no sets yet."
        items={ownSets.map((set) => ({
          id: set.id,
          label: set.title,
          isOn: sets.some(({ id }) => id === set.id),
        }))}
        onToggle={(setId, isIn) =>
          run(() => setInFolder({ data: { folderId: folder.id, setId, isIn } }))
        }
        onClose={close}
      />
      <FolderDialog
        open={open === 'edit'}
        folder={folder}
        onClose={close}
        onSaved={() => {
          close()
          void run(async () => {})
        }}
      />
      <Confirm
        open={open === 'delete'}
        title="Delete this folder?"
        text="The sets in it stay in your library."
        action="Delete folder"
        busy={busy}
        onClose={close}
        onConfirm={() =>
          run(async () => {
            await deleteFolder({ data: folder.id })
            await navigate({ to: '/', search: { tab: 'folders' } })
          })
        }
      />
    </Page>
  )
}
