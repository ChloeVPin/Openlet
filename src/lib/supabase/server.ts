import { createServerClient } from '@supabase/ssr'
import { getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server'
import type { CookieOptions } from '@supabase/ssr'

/**
 * Server-side Supabase client for TanStack Start.
 *
 * Usage:
 *   const { supabase, flushCookies } = createClient()
 *   const { data: { user } } = await supabase.auth.getUser()
 *   flushCookies()
 *
 * flushCookies() must be called after every auth operation to ensure
 * cookies are written to the response. In serverless environments the
 * response may be sent immediately after the handler returns, so we
 * cannot rely on setTimeout.
 */
export function createClient() {
  const headers = getRequestHeaders()
  const cookie = headers.get('cookie') ?? ''
  const pendingCookies: string[] = []

  const supabase = createServerClient(
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
    process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '',
    {
      cookies: {
        get(key: string) {
          const match = cookie.match(
            new RegExp(`(?:^|;\\s*)${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]*)`),
          )
          return match ? decodeURIComponent(match[1]) : undefined
        },
        set(key: string, value: string, options: CookieOptions) {
          let c = `${key}=${encodeURIComponent(value)}`
          if (options.path) c += `; Path=${options.path}`
          if (options.maxAge !== undefined) c += `; Max-Age=${options.maxAge}`
          if (options.httpOnly) c += '; HttpOnly'
          if (options.secure) c += '; Secure'
          if (options.sameSite) c += `; SameSite=${options.sameSite}`
          pendingCookies.push(c)
        },
        remove(key: string, _options: CookieOptions) {
          pendingCookies.push(`${key}=; Max-Age=0; Path=/`)
        },
      },
    },
  )

  function flushCookies() {
    if (pendingCookies.length > 0) {
      // One Set-Cookie header per cookie. setResponseHeaders (plural) would join
      // the array into a single header, which browsers read as one broken cookie.
      setResponseHeader('set-cookie', pendingCookies)
      pendingCookies.length = 0
    }
  }

  return { supabase, flushCookies }
}
