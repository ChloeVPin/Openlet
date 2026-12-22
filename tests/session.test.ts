import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createServerEntry, getResponseHeaders } from '@tanstack/react-start/server'
import { createClient } from '../src/lib/supabase/server'

const inOneHour = () => Math.floor(Date.now() / 1000) + 3600
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** Asks the app who is signed in, inside a real server request, and collects the cookies it sets. */
async function getUser(cookie: string) {
  let user: unknown
  let cookies: string[] = []
  const entry = createServerEntry({
    fetch: async () => {
      const { supabase, flushCookies } = createClient()
      user = (await supabase.auth.getUser()).data.user
      flushCookies()
      cookies = getResponseHeaders().getSetCookie()
      return new Response('ok')
    },
  })
  await entry.fetch(new Request('http://localhost:3000/', { headers: { cookie } }))
  return { user, cookies }
}

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'http://supabase.test')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key')
})

describe('a forged openlet_session cookie', () => {
  const forged = [
    encode({ alg: 'HS256', typ: 'JWT' }),
    encode({ userId: 'victim', email: 'victim@example.com', exp: inOneHour() }),
    'not-a-signature',
  ].join('.')

  it.each([
    ['without AUTH_SECRET', undefined],
    ['with AUTH_SECRET', 'any-secret'],
  ])('gives no user %s', async (_name, secret) => {
    vi.stubEnv('AUTH_SECRET', secret)
    const { user } = await getUser(`openlet_session=${forged}`)
    expect(user).toBeNull()
  })
})

describe('a Supabase session too large for one cookie', () => {
  // Supabase names its cookie after the first part of the project's host name.
  const cookieName = 'sb-supabase-auth-token'
  const user = { id: 'user-1', email: 'user@example.com', user_metadata: { bio: 'x'.repeat(6000) } }
  const session = (accessToken: string, expiresAt: number) => ({
    access_token: accessToken,
    refresh_token: `${accessToken}-refresh`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    user,
  })

  it('is refreshed as separate cookies that still sign the user in', async () => {
    const requests: string[] = []
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input instanceof Request ? input.url : input)
      requests.push(new URL(url).pathname)
      if (url.includes('/auth/v1/token')) return Response.json(session('fresh', inOneHour()))
      const token = new Headers(init?.headers).get('authorization')
      return token === 'Bearer fresh'
        ? Response.json(user)
        : Response.json({ message: 'bad token' }, { status: 401 })
    })

    const expired = `base64-${encode({ ...session('stale', 1), user: null })}`
    const first = await getUser(`${cookieName}=${expired}`)
    expect(first.user).toMatchObject({ id: user.id })

    const cookies = first.cookies.map((c) => c.split(';')[0])
    const written = cookies.filter((c) => !c.endsWith('=')).map((c) => c.split('=')[0])
    expect(written).toEqual([`${cookieName}.0`, `${cookieName}.1`, `${cookieName}.2`])

    requests.length = 0
    const second = await getUser(cookies.join('; '))
    expect(second.user).toMatchObject({ id: user.id })
    expect(requests).toEqual(['/auth/v1/user'])
  })
})
