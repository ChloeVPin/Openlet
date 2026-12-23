import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'

type User = { id: string; email: string; password?: string }

/**
 * The part of Supabase Auth that Openlet uses, on this machine, with really signed
 * tokens. Emails are not sent: they land in `mail`.
 */
export async function startSupabase({ port = 0, google = false } = {}) {
  const secret = randomUUID()
  const users: User[] = []
  const mail: { to: string; link: string }[] = []
  const refreshTokens = new Map<string, string>()
  const metadata = new Map<string, Record<string, unknown>>()
  const codes = new Map<string, { userId: string; challenge: string }>()
  const settings = { google, disableSignup: false, confirmEmail: false }

  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const sign = (text: string) => createHmac('sha256', secret).update(text).digest('base64url')

  function tokenFor(userId: string, seconds = 3600) {
    const exp = Math.floor(Date.now() / 1000) + seconds
    const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: userId, role: 'authenticated', exp })}`
    return `${body}.${sign(body)}`
  }

  function userOf(request: IncomingMessage) {
    const [head, body, signature = ''] = (request.headers.authorization ?? '')
      .replace('Bearer ', '')
      .split('.')
    const expected = Buffer.from(sign(`${head}.${body}`))
    const given = Buffer.from(signature)
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return
    const { sub, exp } = JSON.parse(Buffer.from(body!, 'base64url').toString())
    return exp > Date.now() / 1000 ? users.find((user) => user.id === sub) : undefined
  }

  const publicUser = ({ id, email }: User) => ({
    id,
    email,
    aud: 'authenticated',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: metadata.get(id) ?? {},
    created_at: '2026-01-01T00:00:00Z',
  })

  function session(user: User) {
    const refreshToken = randomUUID()
    refreshTokens.set(refreshToken, user.id)
    return {
      access_token: tokenFor(user.id),
      refresh_token: refreshToken,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: publicUser(user),
    }
  }

  /** The address Supabase would send someone back to, with a code to trade for a session. */
  function linkBack(user: User, redirectTo: string, challenge: string) {
    const code = randomUUID()
    codes.set(code, { userId: user.id, challenge })
    const link = new URL(redirectTo)
    link.searchParams.set('code', code)
    return link.href
  }

  function addUser(email: string, password?: string) {
    const user = { id: randomUUID(), email, password }
    users.push(user)
    return user
  }

  const failure = (status: number, code: string) => ({
    status,
    body: { code, message: code },
  })

  type Reply = { status: number; body: Record<string, unknown> }

  function answer(request: IncomingMessage, url: URL, body: Record<string, string>): Reply {
    const find = (email = '') => users.find((user) => user.email === email.toLowerCase())
    const redirectTo = url.searchParams.get('redirect_to') ?? ''

    switch (`${request.method} ${url.pathname.replace('/auth/v1', '')}`) {
      case 'GET /settings':
        return {
          status: 200,
          body: {
            external: { email: true, google: settings.google },
            disable_signup: settings.disableSignup,
          },
        }
      case 'GET /user': {
        const user = userOf(request)
        return user ? { status: 200, body: publicUser(user) } : failure(403, 'bad_jwt')
      }
      case 'POST /logout':
        return { status: 204, body: {} }
      case 'POST /signup': {
        if (settings.disableSignup) return failure(422, 'signup_disabled')
        if (find(body.email)) return failure(422, 'user_already_exists')
        if (body.password!.length < 6) return failure(422, 'weak_password')
        const user = addUser(body.email!.toLowerCase(), body.password)
        if (!settings.confirmEmail) return { status: 200, body: session(user) }
        mail.push({ to: user.email, link: linkBack(user, redirectTo, body.code_challenge!) })
        return { status: 200, body: publicUser(user) }
      }
      case 'POST /otp': {
        const user = find(body.email)
        if (!user) return failure(422, 'otp_disabled')
        mail.push({ to: user.email, link: linkBack(user, redirectTo, body.code_challenge!) })
        return { status: 200, body: {} }
      }
      case 'POST /token': {
        const grant = url.searchParams.get('grant_type')
        if (grant === 'password') {
          const user = find(body.email)
          return user && user.password === body.password
            ? { status: 200, body: session(user) }
            : failure(400, 'invalid_credentials')
        }
        if (grant === 'refresh_token') {
          const user = users.find(({ id }) => id === refreshTokens.get(body.refresh_token!))
          refreshTokens.delete(body.refresh_token!)
          return user
            ? { status: 200, body: session(user) }
            : failure(400, 'refresh_token_not_found')
        }
        const code = codes.get(body.auth_code!)
        const challenge = createHash('sha256')
          .update(body.code_verifier ?? '')
          .digest('base64url')
        if (code?.challenge !== challenge) return failure(400, 'bad_code_verifier')
        codes.delete(body.auth_code!)
        return { status: 200, body: session(users.find(({ id }) => id === code.userId)!) }
      }
    }
    return failure(404, 'not_found')
  }

  const server = createServer(async (request, response) => {
    let text = ''
    for await (const chunk of request) text += chunk
    const { status, body } = answer(
      request,
      new URL(request.url!, 'http://localhost'),
      text ? JSON.parse(text) : {},
    )
    response.writeHead(status, {
      'content-type': 'application/json',
      'x-supabase-api-version': '2024-01-01',
    })
    response.end(status === 204 ? undefined : JSON.stringify(body))
  })
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
  const address = server.address() as { port: number }

  return {
    url: `http://127.0.0.1:${address.port}`,
    settings,
    mail,
    metadata,
    addUser,
    tokenFor,
    stop: () => new Promise((resolve) => server.close(resolve)),
  }
}
