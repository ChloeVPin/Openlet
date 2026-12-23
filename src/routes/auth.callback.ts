import { createFileRoute } from '@tanstack/react-router'
import { supabaseAuth, takeNext } from '../lib/server/supabase'

/** Where Google and emailed links lead back to, with a code to trade for a session. */
export const Route = createFileRoute('/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { searchParams } = new URL(request.url)
        const code = searchParams.get('code')
        const error = code
          ? (await supabaseAuth().exchangeCodeForSession(code)).error
          : searchParams.get('error_description')
        if (error || !code) console.error('[openlet] Sign-in link:', error || 'it had no code')
        const location = error || !code ? '/signin?notice=link' : takeNext()
        return new Response(null, { status: 302, headers: { location } })
      },
    },
  },
})
