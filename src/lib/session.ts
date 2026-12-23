import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from './db'
import { profiles } from './db/schema'
import { limitTries } from './server/limit'
import { limitedByAddress, signedIn } from './server/middleware'
import { callbackUrl, readSignInOptions, supabaseAuth, unreachable } from './server/supabase'
import { currentUser, type SessionUser } from './server/user'
import { UserError } from './user-error'

export const getUser = createServerFn({ method: 'GET' }).handler(() => currentUser())

export const getSignInOptions = createServerFn({ method: 'GET' }).handler(() => readSignInOptions())

/** For `beforeLoad` on pages that need an account. */
export function requireUser({
  context,
  location,
}: {
  context: { user: SessionUser | null }
  location: { href: string }
}) {
  if (!context.user) throw redirect({ to: '/signin', search: { next: location.href } })
}

const PROBLEMS: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match an account.',
  email_not_confirmed: 'Confirm your email first. The link is in your inbox.',
  user_already_exists: 'That email already has an account. Sign in instead.',
  email_exists: 'That email already has an account. Sign in instead.',
  email_address_invalid: 'That doesn’t look like an email address.',
  weak_password: 'Use a longer password.',
  signup_disabled: 'New accounts are turned off here.',
  over_email_send_rate_limit: 'Too many emails were asked for. Wait a few minutes, then try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes, then try again.',
  email_address_not_authorized:
    'This copy of Openlet can’t send email to that address yet. Whoever hosts it needs to turn off Confirm email in Supabase, or connect an email service.',
  user_banned: 'This account is turned off.',
}

function check(error: AuthError | null) {
  if (!error) return
  if (isAuthRetryableFetchError(error)) throw unreachable()
  console.error(`[openlet] Sign-in: ${error.code ?? ''} ${error.message}`)
  throw new UserError(PROBLEMS[error.code ?? ''] ?? 'That didn’t work. Try again.')
}

const email = z.email().max(320)
const next = z.string().max(2000).optional()

export const signIn = createServerFn({ method: 'POST' })
  .middleware([limitedByAddress])
  .validator(z.object({ email, password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    await limitTries(data.email)
    check((await supabaseAuth().signInWithPassword(data)).error)
  })

export const createAccount = createServerFn({ method: 'POST' })
  .middleware([limitedByAddress])
  .validator(z.object({ email, password: z.string().min(1).max(200), next }))
  .handler(async ({ data }) => {
    await limitTries(data.email)
    const { data: result, error } = await supabaseAuth().signUp({
      email: data.email,
      password: data.password,
      options: { emailRedirectTo: callbackUrl(data.next) },
    })
    check(error)
    // No session means Supabase wants the address confirmed first.
    return { signedIn: result.session !== null }
  })

export const emailSignInLink = createServerFn({ method: 'POST' })
  .middleware([limitedByAddress])
  .validator(z.object({ email, next }))
  .handler(async ({ data }) => {
    await limitTries(data.email)
    const { error } = await supabaseAuth().signInWithOtp({
      email: data.email,
      options: { emailRedirectTo: callbackUrl(data.next), shouldCreateUser: false },
    })
    // An unknown address looks the same as a known one.
    if (error?.code !== 'otp_disabled' && error?.code !== 'user_not_found') check(error)
  })

export const startGoogleSignIn = createServerFn({ method: 'POST' })
  .middleware([limitedByAddress])
  .validator(z.object({ next }))
  .handler(async ({ data }) => {
    if (!(await readSignInOptions()).google)
      throw new UserError('Google sign-in is not set up here.')
    const { data: result, error } = await supabaseAuth().signInWithOAuth({
      provider: 'google',
      options: { redirectTo: callbackUrl(data.next), skipBrowserRedirect: true },
    })
    check(error)
    return { url: result.url! }
  })

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  await supabaseAuth().signOut({ scope: 'local' })
})

/**
 * Deletes everything this person made. With Supabase's own database the sign-in
 * goes too; with a separate one Openlet cannot reach it, and says so.
 */
export const deleteAccount = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .handler(async ({ context: { user } }) => {
    await db().delete(profiles).where(eq(profiles.id, user.id))
    const signInDeleted = await db()
      .execute(sql`delete from auth.users where id::text = ${user.id} returning id`)
      .then(
        (rows) => rows.length > 0,
        // No such table here, or no right to touch it.
        () => false,
      )
    await supabaseAuth().signOut({ scope: 'local' })
    return { signInDeleted }
  })
