import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'
import { BackLink, Page } from '../components/page'
import { SetEditor } from '../components/set-editor'
import { getSet, updateSet } from '../lib/actions'
import { requireUser } from '../lib/session'

export const Route = createFileRoute('/set/$id/edit')({
  beforeLoad: requireUser,
  loader: async ({ params }) => {
    const { set } = await getSet({ data: params.id })
    if (!set.isOwner) throw notFound()
    return set
  },
  head: () => ({ meta: [{ title: 'Edit set · Openlet' }] }),
  component: Edit,
})

function Edit() {
  const set = Route.useLoaderData()
  const navigate = useNavigate()
  return (
    <Page>
      <BackLink to="/set/$id" params={{ id: set.id }}>
        <span className="max-w-60 truncate">{set.title}</span>
      </BackLink>
      <SetEditor
        heading="Edit set"
        initial={set}
        onSave={async (draft) => {
          await updateSet({ data: { ...draft, setId: set.id } })
          await navigate({ to: '/set/$id', params: { id: set.id } })
        }}
      />
    </Page>
  )
}
