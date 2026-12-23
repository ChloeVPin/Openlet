import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { migrateDatabase } from '../scripts/migrate'
import { createDatabase } from './support/database'
import { freePort } from './support/postgres'
import { startSupabase } from './support/supabase'

/*
 * The built app, started the way `pnpm start` does. Run `pnpm build` first;
 * `pnpm test` does.
 */

const running: { kill: () => void }[] = []
afterAll(() => running.forEach((app) => app.kill()))

async function startApp(env: Record<string, string>) {
  const port = await freePort()
  const { scripts } = (await import('../package.json', { with: { type: 'json' } })).default
  const app = spawn('pnpm', ['exec', ...scripts.start.split(' ')], {
    env: { ...process.env, DATABASE_URL: '', SUPABASE_URL: '', PORT: String(port), ...env },
    detached: true,
  })
  let output = ''
  app.stdout.on('data', (data) => (output += data))
  app.stderr.on('data', (data) => (output += data))
  running.push({ kill: () => process.kill(-app.pid!) })

  const url = `http://localhost:${port}`
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${url}/robots.txt`).catch(() => null)) break
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return {
    get output() {
      return output
    },
    get: (path: string, cookie = '') =>
      fetch(url + path, { headers: { cookie }, redirect: 'manual' }),
  }
}

let supabase: Awaited<ReturnType<typeof startSupabase>>
let app: Awaited<ReturnType<typeof startApp>>
let env: Record<string, string>

beforeAll(async () => {
  supabase = await startSupabase()
  const DATABASE_URL = await createDatabase()
  await migrateDatabase(DATABASE_URL, () => {})
  env = { DATABASE_URL, SUPABASE_URL: supabase.url, SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }
  app = await startApp(env)
})
afterAll(() => supabase.stop())

// Supabase names its cookies after the first part of the project's address.
const COOKIE = 'sb-127-auth-token'
const encode = (value: unknown) =>
  `base64-${Buffer.from(JSON.stringify(value)).toString('base64url')}`

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0]!)
    .filter((cookie) => !cookie.endsWith('='))
    .join('; ')

/** Follows a link from an email, as the browser that asked for it. */
async function signIn(email: string) {
  const verifier = randomUUID() + randomUUID()
  const code_challenge = createHash('sha256').update(verifier).digest('base64url')
  const redirect = encodeURIComponent('http://localhost/auth/callback')
  await fetch(`${supabase.url}/auth/v1/otp?redirect_to=${redirect}`, {
    method: 'POST',
    body: JSON.stringify({ email, code_challenge }),
  })
  const link = new URL(supabase.mail.at(-1)!.link)
  const cookie = `${COOKIE}-code-verifier=${encode(verifier)}; openlet-next=%2Fcreate`
  return app.get(link.pathname + link.search, cookie)
}

describe('without an account', () => {
  it('leads to the sign-in page', async () => {
    const response = await app.get('/')
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toContain('/signin')
    const page = await app.get('/signin')
    expect(page.status).toBe(200)
    expect(await page.text()).toContain('Sign in')
  })

  it('refuses the private parts', async () => {
    expect((await app.get('/api/sets/any/csv')).status).toBe(401)
    for (const path of ['/study', '/create', '/set/any', '/folder/any'])
      expect((await app.get(path)).status).toBe(307)
  })
})

describe('a forged session', () => {
  const session = (token: string) => ({
    access_token: token,
    refresh_token: 'x',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: { id: 'victim', email: 'victim@example.com' },
  })

  it('is refused', async () => {
    const victim = supabase.addUser('victim@example.com')
    const real = supabase.tokenFor(victim.id)
    const forged = `${real.split('.').slice(0, 2).join('.')}.${'A'.repeat(43)}`

    expect((await app.get('/api/sets/any/csv', `${COOKIE}=${encode(session(real))}`)).status).toBe(
      404,
    )
    for (const cookie of [
      `${COOKIE}=${encode(session(forged))}`,
      `openlet_session=${forged}`,
      `${COOKIE}=nonsense`,
    ]) {
      expect((await app.get('/api/sets/any/csv', cookie)).status).toBe(401)
      expect((await app.get('/', cookie)).status).toBe(307)
    }
  })
})

describe('a link from an email', () => {
  it('signs in with cookies that scripts cannot read, and leads on', async () => {
    supabase.addUser('ada@example.com')
    const response = await signIn('ada@example.com')
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('/create')
    const set = response.headers.getSetCookie().filter((cookie) => !/=;/.test(cookie))
    expect(set.length).toBeGreaterThan(0)
    for (const cookie of set) expect(cookie).toMatch(/httponly/i)

    const library = await app.get('/', cookiesOf(response))
    expect(library.status).toBe(200)
    expect(await library.text()).toContain('Make your first set')
  })

  it('works when the session needs more than one cookie, and when it is renewed', async () => {
    const user = supabase.addUser('long@example.com')
    supabase.metadata.set(user.id, { full_name: 'Ada', bio: 'x'.repeat(6000) })
    const cookies = cookiesOf(await signIn('long@example.com'))
    expect(cookies.match(/auth-token\.\d/g)!.length).toBeGreaterThan(1)
    expect((await app.get('/', cookies)).status).toBe(200)

    // The same session an hour later.
    const old = cookies
      .split('; ')
      .map((cookie) => cookie.slice(cookie.indexOf('=') + 1))
      .join('')
      .replace('base64-', '')
    const session = JSON.parse(Buffer.from(old, 'base64url').toString())
    const expired = { ...session, expires_at: 1, access_token: supabase.tokenFor(user.id, -10) }
    const value = encode(expired)
    const chunks = [value.slice(0, 3000), value.slice(3000, 6000), value.slice(6000)]
    const stale = chunks.map((chunk, i) => `${COOKIE}.${i}=${chunk}`).join('; ')
    const renewed = await app.get('/', stale)
    expect(renewed.status).toBe(200)
    expect((await app.get('/', cookiesOf(renewed))).status).toBe(200)
  })

  it('opened somewhere else says so', async () => {
    const response = await app.get('/auth/callback?code=stolen')
    expect(response.headers.get('location')).toBe('/signin?notice=link')
  })
})

it('offers Google only when Supabase has it turned on', async () => {
  expect(await (await app.get('/signin')).text()).not.toContain('Continue with Google')
  const other = await startSupabase({ google: true })
  const withGoogle = await startApp({ ...env, SUPABASE_URL: other.url })
  expect(await (await withGoogle.get('/signin')).text()).toContain('Continue with Google')
  await other.stop()
})

it('sends safe headers, and lets only its own scripts run', async () => {
  const { headers, ...page } = await app.get('/signin').then(async (response) => ({
    headers: response.headers,
    text: await response.text(),
  }))
  expect(headers.get('x-frame-options')).toBe('DENY')
  expect(headers.get('x-content-type-options')).toBe('nosniff')
  const nonce = /script-src 'self' 'nonce-([^']+)'/.exec(
    headers.get('content-security-policy')!,
  )![1]
  for (const [script] of page.text.matchAll(/<script(?![^>]*\bsrc=)[^>]*>/g))
    expect(script).toContain(`nonce="${nonce}"`)
})

it('serves its files', async () => {
  const response = await app.get('/icon.svg')
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toContain('image/svg+xml')
})

describe('without its settings', () => {
  it('says which are missing, on the page and in the log', async () => {
    const bare = await startApp({ SUPABASE_PUBLISHABLE_KEY: 'sb_secret_oops' })
    const response = await bare.get('/')
    expect(response.status).toBe(503)
    const page = await response.text()
    for (const text of ['DATABASE_URL is missing', 'SUPABASE_URL is missing', 'secret key']) {
      expect(page).toContain(text)
      expect(bare.output).toContain(text)
    }
    expect(page).not.toContain('oops')
  })

  it('says when the database has no tables yet', async () => {
    const empty = await startApp({ ...env, DATABASE_URL: await createDatabase() })
    const user = supabase.addUser('early@example.com')
    const session = {
      access_token: supabase.tokenFor(user.id),
      refresh_token: 'x',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: user.id },
    }
    const response = await empty.get('/', `${COOKIE}=${encode(session)}`)
    expect(await response.text()).toContain('pnpm db:migrate')
  })
})
