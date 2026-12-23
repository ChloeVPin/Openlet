import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { CardText, paper } from '../components/flashcard'
import { FolderDialog } from '../components/folder-dialog'
import { Icon } from '../components/icons'
import { Message, Page } from '../components/page'
import { count, Rows, SetRow } from '../components/set-row'
import { Button, buttonClass } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { getLibrary, getPublicSets } from '../lib/actions'
import { cn } from '../lib/cn'
import { requireUser } from '../lib/session'
import { formatDue } from '../lib/time'

const TABS = { sets: 'Sets', folders: 'Folders', public: 'Public' }

export const Route = createFileRoute('/')({
  validateSearch: ({ tab }: { tab?: unknown }): { tab?: 'folders' | 'public' } =>
    tab === 'folders' || tab === 'public' ? { tab } : {},
  beforeLoad: requireUser,
  loaderDeps: ({ search }) => ({ isPublic: search.tab === 'public' }),
  loader: async ({ deps }) => {
    const [library, publicSets] = await Promise.all([
      getLibrary(),
      deps.isPublic ? getPublicSets() : [],
    ])
    return { ...library, publicSets }
  },
  head: () => ({ meta: [{ title: 'Library · Openlet' }] }),
  component: Library,
})

function Library() {
  const { sets, folders, publicSets } = Route.useLoaderData()
  const { tab = 'sets' } = Route.useSearch()
  const [filter, setFilter] = useState('')
  const [naming, setNaming] = useState(false)
  const navigate = useNavigate()

  const matches = (text: string) => text.toLowerCase().includes(filter.trim().toLowerCase())
  const shownSets = (tab === 'public' ? publicSets : sets).filter((set) =>
    matches(`${set.title} ${set.subject}`),
  )
  const shownFolders = folders.filter((folder) => matches(folder.name))
  const all = tab === 'folders' ? folders : tab === 'public' ? publicSets : sets
  const nothingShown = (tab === 'folders' ? shownFolders : shownSets).length === 0

  return (
    <Page>
      <h1 className="sr-only">Library</h1>
      <Pile />

      <div className="mt-10 mb-3 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Library" className="-ml-3 flex">
          {Object.entries(TABS).map(([key, label]) => (
            <Link
              key={key}
              to="/"
              search={key === 'sets' ? {} : { tab: key as 'folders' | 'public' }}
              resetScroll={false}
              onClick={() => setFilter('')}
              aria-current={tab === key ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center rounded-control px-3 text-large font-semibold pointer-coarse:h-11',
                tab === key ? 'text-ink' : 'text-ink-3 hover:text-ink',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 max-sm:w-full">
          {tab === 'folders' && (
            <Button look="plain" onClick={() => setNaming(true)}>
              <Icon name="plus" />
              New folder
            </Button>
          )}
          {all.length > 7 && (
            <Input
              type="search"
              aria-label="Filter by name"
              placeholder="Filter"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="h-10 sm:w-48"
            />
          )}
        </div>
      </div>

      {nothingShown ? (
        <p className="py-10 text-center text-ink-2">
          {filter
            ? `Nothing here is called “${filter.trim()}”.`
            : tab === 'folders'
              ? 'A folder keeps sets together, like the ones for one exam.'
              : tab === 'public'
                ? 'Nobody has made a set public yet.'
                : 'Your sets will be listed here.'}
        </p>
      ) : tab === 'folders' ? (
        <Rows>
          {shownFolders.map((folder) => (
            <li key={folder.id}>
              <Link
                to="/folder/$id"
                params={{ id: folder.id }}
                className="flex items-center gap-3.5 rounded-control p-2.5 hover:bg-page"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-control bg-page text-ink-2">
                  <Icon name="folder" className="size-6" />
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{folder.name}</span>
                <span className="text-small text-ink-2 tabular-nums">
                  {count(folder.setCount, 'set')}
                </span>
              </Link>
            </li>
          ))}
        </Rows>
      ) : (
        <Rows>
          {shownSets.map((set) => (
            <SetRow key={set.id} set={set} />
          ))}
        </Rows>
      )}

      <FolderDialog
        open={naming}
        onClose={() => setNaming(false)}
        onSaved={(id) => navigate({ to: '/folder/$id', params: { id } })}
      />
    </Page>
  )
}

const top = `${paper} flex min-h-80 flex-col items-center gap-8 px-6 pt-14 pb-8 sm:min-h-96`

/** The next card, on top of the ones waiting behind it. */
function Pile() {
  const { sets, nextCard, nextDue } = Route.useLoaderData()
  const due = sets.reduce((sum, set) => sum + set.due, 0)
  const fresh = sets.reduce((sum, set) => sum + (set.isOwner ? set.fresh : 0), 0)
  const waiting = due || Math.min(fresh, 20)

  if (sets.length === 0)
    return (
      <section className={top}>
        <div className="grid flex-1 place-items-center">
          <CardText>Make your first set</CardText>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/create" className={buttonClass({ size: 'large' })}>
            New set
          </Link>
          <Link
            to="/create"
            search={{ import: true }}
            className={buttonClass({ look: 'plain', size: 'large' })}
          >
            Import cards
          </Link>
        </div>
      </section>
    )

  if (waiting === 0)
    return (
      <Message
        title="Nothing to study right now"
        text={
          nextDue ? `The next card is due ${formatDue(nextDue)}.` : 'Your sets have no cards yet.'
        }
      />
    )

  return (
    <section className="relative isolate pb-4">
      {waiting > 2 && (
        <div
          aria-hidden
          className="absolute inset-x-8 top-8 bottom-0 -z-10 rounded-card bg-paper/60 shadow-card"
        />
      )}
      {waiting > 1 && (
        <div
          aria-hidden
          className="absolute inset-x-4 top-4 bottom-2 -z-10 rounded-card bg-paper/80 shadow-card"
        />
      )}
      <div className={top}>
        <div className="grid w-full flex-1 place-items-center">
          {nextCard && <CardText className="line-clamp-4">{nextCard}</CardText>}
        </div>
        <Link to="/study" className={buttonClass({ size: 'large' }, 'tabular-nums')}>
          Study {waiting.toLocaleString('en')} {due ? 'due' : 'new'}
        </Link>
      </div>
    </section>
  )
}
