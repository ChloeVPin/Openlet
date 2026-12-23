import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { StudySession } from '../components/study-session'
import { getQueue } from '../lib/actions'
import { requireUser } from '../lib/session'

export const Route = createFileRoute('/set/$id/learn')({
  beforeLoad: requireUser,
  loader: ({ params }) => getQueue({ data: { setId: params.id } }),
  head: () => ({ meta: [{ title: 'Study · Openlet' }] }),
  component: Study,
})

function Study() {
  const router = useRouter()
  const { id } = Route.useParams()
  const queue = Route.useLoaderData()
  const [round, setRound] = useState(0)
  const more = () => router.invalidate({ sync: true }).then(() => setRound(round + 1))
  return <StudySession key={round} queue={queue} setId={id} onMore={more} />
}
