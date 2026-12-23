import { createFileRoute, redirect } from '@tanstack/react-router'

/** An address older copies used. */
export const Route = createFileRoute('/signup')({
  beforeLoad: () => {
    throw redirect({ to: '/signin' })
  },
})
