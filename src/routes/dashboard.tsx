import { createFileRoute, redirect } from '@tanstack/react-router'

/** An address older copies used. */
export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    throw redirect({ to: '/' })
  },
})
