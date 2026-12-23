import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { Flashcards } from '../components/practice/flashcards'
import { Match } from '../components/practice/match'
import { Test } from '../components/practice/test'
import { Write } from '../components/practice/write'
import { StudyEnd, StudyFrame } from '../components/study-frame'
import { buttonClass } from '../components/ui/button'
import { getSet } from '../lib/actions'
import { askable } from '../lib/questions'
import { requireUser } from '../lib/session'

const MODES = { flashcards: Flashcards, write: Write, test: Test, match: Match }

/** Practice. It never changes when a card is due. */
export const Route = createFileRoute('/set/$id/$mode')({
  // Every round is shuffled, which the server and the browser would do differently.
  ssr: 'data-only',
  validateSearch: ({ starred }: { starred?: unknown }): { starred?: true } =>
    starred === true ? { starred } : {},
  beforeLoad: requireUser,
  loader: async ({ params }) => {
    if (!Object.hasOwn(MODES, params.mode)) throw notFound()
    return (await getSet({ data: params.id })).set
  },
  head: ({ loaderData }) => ({ meta: [{ title: `${loaderData?.title ?? 'Practice'} · Openlet` }] }),
  component: Practice,
})

function Practice() {
  const set = Route.useLoaderData()
  const { mode } = Route.useParams()
  const { starred } = Route.useSearch()
  const [round, setRound] = useState(0)
  const cards = useMemo(() => {
    const chosen = starred ? set.cards.filter((card) => card.isStarred) : set.cards
    return mode === 'flashcards' ? chosen : askable(chosen)
  }, [set, starred, mode])

  if (cards.length < (mode === 'match' ? 2 : 1))
    return (
      <StudyFrame title="Practice" setId={set.id}>
        <StudyEnd
          title="Not enough cards"
          text={
            mode === 'match'
              ? 'Matching takes two cards with a term and a definition.'
              : 'This takes a card with a term and a definition.'
          }
        >
          <Link to="/set/$id" params={{ id: set.id }} className={buttonClass({ look: 'quiet' })}>
            Back to the set
          </Link>
        </StudyEnd>
      </StudyFrame>
    )

  const Mode = MODES[mode as keyof typeof MODES]
  return (
    <Mode
      key={`${mode} ${round}`}
      setId={set.id}
      cards={cards}
      onAgain={() => setRound(round + 1)}
    />
  )
}
