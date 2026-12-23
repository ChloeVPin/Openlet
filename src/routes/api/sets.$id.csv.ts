import { createFileRoute } from '@tanstack/react-router'
import { readSet } from '../../lib/data/sets'
import { db } from '../../lib/db'
import { toCsv } from '../../lib/parsers'
import { currentUser } from '../../lib/server/user'

/** A set as a CSV file. */
export const Route = createFileRoute('/api/sets/$id/csv')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const user = await currentUser()
        if (!user) return new Response('Sign in first.', { status: 401 })
        const set = await readSet(db(), user.id, params.id)
        if (!set) return new Response('There is no such set.', { status: 404 })
        const name = encodeURIComponent(
          set.title.replace(/[/\\:*?"<>|\p{Cc}]/gu, ' ').trim() || 'cards',
        )
        return new Response(toCsv(set.cards), {
          headers: {
            'content-type': 'text/csv; charset=utf-8',
            'content-disposition': `attachment; filename="cards.csv"; filename*=UTF-8''${name}.csv`,
            'cache-control': 'no-store',
          },
        })
      },
    },
  },
})
