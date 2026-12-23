import { createFileRoute, Link, redirect } from '@tanstack/react-router'
import { CardList } from '../components/card-list'
import { Page } from '../components/page'
import { count } from '../components/set-row'
import { buttonClass } from '../components/ui/button'
import { getPublicSet } from '../lib/actions'

/** A shared set, for people without an account. */
export const Route = createFileRoute('/public/$id')({
  beforeLoad: ({ context, params }) => {
    if (context.user) throw redirect({ to: '/set/$id', params })
  },
  loader: ({ params }) => getPublicSet({ data: params.id }),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? 'Cards'} · Openlet` },
      { property: 'og:title', content: loaderData?.title ?? 'Openlet' },
      {
        property: 'og:description',
        content: loaderData?.description || count(loaderData?.cards.length ?? 0, 'flashcard'),
      },
    ],
  }),
  component: PublicSet,
})

function PublicSet() {
  const set = Route.useLoaderData()
  return (
    <Page>
      <header className="mb-10 grid justify-items-start gap-2">
        <h1 className="text-title font-semibold tracking-[-0.01em] wrap-anywhere">{set.title}</h1>
        <p className="text-ink-2">{count(set.cards.length, 'card')}</p>
        {set.description && <p className="max-w-prose whitespace-pre-line">{set.description}</p>}
        <Link
          to="/signin"
          search={{ next: `/set/${set.id}` }}
          className={buttonClass({ size: 'large' }, 'mt-4')}
        >
          Sign in to study
        </Link>
      </header>
      <CardList cards={set.cards} />
    </Page>
  )
}
