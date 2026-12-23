import { createFileRoute, Link, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { CardList } from '../components/card-list'
import { FolderDialog } from '../components/folder-dialog'
import { Icon, type IconName } from '../components/icons'
import { notifyError } from '../components/notice'
import { BackLink, Message, Page } from '../components/page'
import { CheckDialog, CoverDialog, ShareDialog } from '../components/set-dialogs'
import { count, CoverTile } from '../components/set-row'
import { Button, buttonClass } from '../components/ui/button'
import { Confirm } from '../components/ui/dialog'
import { Menu, MenuItem } from '../components/ui/menu'
import { copySet, deleteSet, getSet, setCover, setInFolder, starCard } from '../lib/actions'
import { requireUser } from '../lib/session'
import { formatDue } from '../lib/time'

export const Route = createFileRoute('/set/$id/')({
  beforeLoad: requireUser,
  loader: ({ params }) => getSet({ data: params.id }),
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.set.title ?? 'Set'} · Openlet` }],
  }),
  component: SetPage,
})

const PRACTICE: { mode: string; label: string; icon: IconName }[] = [
  { mode: 'flashcards', label: 'Flashcards', icon: 'cards' },
  { mode: 'write', label: 'Write', icon: 'write' },
  { mode: 'test', label: 'Test', icon: 'test' },
  { mode: 'match', label: 'Match', icon: 'match' },
]

function SetPage() {
  const { set, folders, nextDue } = Route.useLoaderData()
  const router = useRouter()
  const navigate = useNavigate()
  const [open, setOpen] = useState<'cover' | 'share' | 'folders' | 'new-folder' | 'delete'>()
  const [busy, setBusy] = useState(false)
  const [starredOnly, setStarredOnly] = useState(false)
  const close = () => setOpen(undefined)

  /** Does something to the set, then shows what is true now. */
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

  const due = set.cards.filter((card) => card.isDue).length
  const fresh = Math.min(20, set.cards.filter((card) => card.isNew).length)
  const starred = set.cards.filter((card) => card.isStarred)
  const onlyStarred = starredOnly && starred.length > 0

  return (
    <Page>
      <div className="flex items-center justify-between gap-4">
        <BackLink to="/">Library</BackLink>
        <div className="flex items-center gap-1">
          {set.isOwner ? (
            <Link
              to="/set/$id/edit"
              params={{ id: set.id }}
              className={buttonClass({ look: 'plain' })}
            >
              <Icon name="edit" />
              Edit
            </Link>
          ) : (
            <Button
              look="plain"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const { id } = await copySet({ data: set.id })
                  await navigate({ to: '/set/$id', params: { id } })
                })
              }
            >
              <Icon name="copy" />
              Save a copy
            </Button>
          )}
          <Menu label="More">
            {set.isOwner && (
              <>
                <MenuItem icon="link" onClick={() => setOpen('share')}>
                  Share
                </MenuItem>
                <MenuItem icon="folder" onClick={() => setOpen('folders')}>
                  Folders
                </MenuItem>
                <MenuItem icon="palette" onClick={() => setOpen('cover')}>
                  Cover
                </MenuItem>
              </>
            )}
            <MenuItem icon="download" href={`/api/sets/${set.id}/csv`}>
              Save as CSV
            </MenuItem>
            {set.isOwner && (
              <MenuItem icon="trash" danger onClick={() => setOpen('delete')}>
                Delete
              </MenuItem>
            )}
          </Menu>
        </div>
      </div>
      <header className="mt-4 flex items-start gap-4">
        <CoverTile cover={set.cover} className="size-14 max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <h1 className="text-title font-semibold tracking-[-0.01em] wrap-anywhere">{set.title}</h1>
          <p className="wrap-anywhere text-ink-2">
            {[
              count(set.cards.length, 'card'),
              set.subject,
              set.visibility === 'public' && (set.isOwner ? 'Public' : 'Made by someone else'),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </header>
      {set.description && (
        <p className="mt-4 max-w-prose wrap-anywhere whitespace-pre-line">{set.description}</p>
      )}

      {set.cards.length === 0 ? (
        <Message title="No cards yet">
          {set.isOwner && (
            <Link to="/set/$id/edit" params={{ id: set.id }} className={buttonClass()}>
              Add cards
            </Link>
          )}
        </Message>
      ) : (
        <>
          <div className="mt-8">
            {due || fresh ? (
              <Link
                to="/set/$id/learn"
                params={{ id: set.id }}
                className={buttonClass({ size: 'large' }, 'w-full tabular-nums')}
              >
                Study {(due || fresh).toLocaleString('en')} {due ? 'due' : 'new'}
              </Link>
            ) : (
              <p className="flex h-14 items-center justify-center rounded-panel bg-shade px-4 text-center text-ink-2">
                {nextDue && `The next card is due ${formatDue(nextDue)}.`}
              </p>
            )}
          </div>
          <nav aria-label="Practice" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRACTICE.map(({ mode, label, icon }) => (
              <Link
                key={mode}
                to="/set/$id/$mode"
                params={{ id: set.id, mode }}
                search={onlyStarred ? { starred: true } : {}}
                className={buttonClass({ look: 'quiet' }, 'h-12 rounded-panel pointer-coarse:h-12')}
              >
                <Icon name={icon} className="size-5 text-ink-2" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="mt-10 mb-3 flex min-h-10 items-center justify-between gap-4">
            <h2 className="text-large font-semibold">Cards</h2>
            {starred.length > 0 && (
              <Button
                look="plain"
                aria-pressed={onlyStarred}
                onClick={() => setStarredOnly(!starredOnly)}
                className={onlyStarred ? 'text-blue hover:text-blue-deep' : ''}
              >
                <Icon name="star" filled={onlyStarred} />
                {starred.length} starred
              </Button>
            )}
          </div>
          <CardList
            cards={onlyStarred ? starred : set.cards}
            onStar={(card) =>
              run(() => starCard({ data: { cardId: card.id, isStarred: !card.isStarred } }))
            }
          />
        </>
      )}

      {open === 'cover' && (
        <CoverDialog
          cover={set.cover}
          onClose={(cover) => {
            close()
            if (cover !== set.cover) void run(() => setCover({ data: { setId: set.id, cover } }))
          }}
        />
      )}
      <ShareDialog open={open === 'share'} set={set} onClose={close} run={run} busy={busy} />
      <CheckDialog
        open={open === 'folders'}
        title="Folders"
        empty="You have no folders yet."
        items={folders.map((folder) => ({
          id: folder.id,
          label: folder.name,
          isOn: set.folderIds.includes(folder.id),
        }))}
        onToggle={(folderId, isIn) =>
          run(() => setInFolder({ data: { folderId, setId: set.id, isIn } }))
        }
        onClose={close}
      >
        <Button look="quiet" onClick={() => setOpen('new-folder')}>
          <Icon name="plus" />
          New folder
        </Button>
      </CheckDialog>
      <FolderDialog
        open={open === 'new-folder'}
        onClose={() => setOpen('folders')}
        onSaved={(folderId) => {
          setOpen('folders')
          void run(() => setInFolder({ data: { folderId, setId: set.id, isIn: true } }))
        }}
      />
      <Confirm
        open={open === 'delete'}
        title="Delete this set?"
        text={`${set.title} and what you have learned from it are deleted. This cannot be undone.`}
        action="Delete set"
        busy={busy}
        onClose={close}
        onConfirm={() =>
          run(async () => {
            await deleteSet({ data: set.id })
            await navigate({ to: '/' })
          })
        }
      />
    </Page>
  )
}
