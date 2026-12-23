import { createServerClient } from '@supabase/ssr'
import {
  deleteCookie,
  getCookie,
  getCookies,
  getRequestUrl,
  setCookie,
} from '@tanstack/react-start/server'
import { localPath } from '../local-path'
import { readSettings, SetupError } from '../settings'

/** Where people reach this copy of Openlet, for links that lead back to it. */
export function siteOrigin() {
  return (
    readSettings().siteUrl || getRequestUrl({ xForwardedHost: true, xForwardedProto: true }).origin
  )
}

/** Supabase Auth for the current request. The session lives in cookies only the server reads. */
export function supabaseAuth() {
  const { supabaseUrl, supabaseKey } = readSettings()
  const { auth } = createServerClient(supabaseUrl, supabaseKey, {
    cookieOptions: { httpOnly: true, secure: siteOrigin().startsWith('https:') },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) setCookie(name, value, options)
      },
    },
  })
  return auth
}

const NEXT = { name: 'openlet-next', path: '/auth' }

/**
 * The address Google and emailed links come back to. Supabase only accepts the exact
 * addresses on its list, so where to go afterwards waits in a cookie instead.
 */
export function callbackUrl(next?: string) {
  setCookie(NEXT.name, localPath(next), {
    path: NEXT.path,
    maxAge: 60 * 60,
    httpOnly: true,
    sameSite: 'lax',
  })
  return `${siteOrigin()}/auth/callback`
}

/** Where they were going, once. */
export function takeNext() {
  const next = localPath(getCookie(NEXT.name))
  deleteCookie(NEXT.name, { path: NEXT.path })
  return next
}

export const unreachable = () =>
  new SetupError(
    `The sign-in service at ${readSettings().supabaseUrl} is not answering. Check SUPABASE_URL, and that the project is not paused.`,
  )

export type SignInOptions = { google: boolean; signup: boolean }

let cached: { options: SignInOptions; until: number } | undefined

/**
 * Supabase says which ways to sign in are turned on, so there is nothing to repeat
 * in .env: turning Google on there makes the button appear here.
 */
export async function readSignInOptions(): Promise<SignInOptions> {
  if (cached && cached.until > Date.now()) return cached.options
  const { supabaseUrl, supabaseKey } = readSettings()
  let response: Response
  try {
    response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabaseKey },
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    throw unreachable()
  }
  if (response.status === 401 || response.status === 403)
    throw new SetupError('Supabase refused the key. Check SUPABASE_PUBLISHABLE_KEY.')
  if (!response.ok) throw unreachable()
  const settings = await response.json()
  const options = {
    google: settings.external?.google === true,
    signup: settings.disable_signup !== true,
  }
  cached = { options, until: Date.now() + 60_000 }
  return options
}
