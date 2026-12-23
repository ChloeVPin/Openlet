import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Page } from '../components/page'
import { SetEditor } from '../components/set-editor'
import { createSet } from '../lib/actions'
import { requireUser } from '../lib/session'

export const Route = createFileRoute('/create')({
  validateSearch: (search: { import?: unknown }): { import?: true } =>
    search.import === true ? { import: true } : {},
  beforeLoad: requireUser,
  head: () => ({ meta: [{ title: 'New set · Openlet' }] }),
  component: Create,
})

function Create() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  return (
    <Page>
      <SetEditor
        heading="New set"
        startWithImport={search.import}
        onSave={async ({ removedIds: _, ...data }) => {
          const { id } = await createSet({ data })
          await navigate({ to: '/set/$id', params: { id }, replace: true })
        }}
      />
    </Page>
  )
}
