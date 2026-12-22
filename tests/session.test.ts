import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestHandler } from '@tanstack/react-start/server'
import { createClient } from '../src/lib/supabase/server'

const inOneHour = () => Math.floor(Date.now() / 1000) + 3600
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/** Asks the app who is signed in, inside a real server request. */
async function getUser(cookie: string) {
  let user: unknown
  const handler = requestHandler(async () => {
    const { supabase, flushCookies } = createClient()
    user = (await supabase.auth.getUser()).data.user
    flushCookies()
    return new Response('ok')
  })
  const response = await handler(
    new Request('http://localhost:3000/', { headers: { cookie } }),
    {},
  )
  return { user, response }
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
