import { isNotFound, isRedirect, redirect } from '@tanstack/react-router'
import { createMiddleware } from '@tanstack/react-start'
import { getRequestIP } from '@tanstack/react-start/server'
import { ZodError } from 'zod'
import { explainDatabaseError, findSettingProblems, SetupError } from '../settings'
import { setupPage } from '../setup-page'
import { UserError } from '../user-error'
import { limit } from './limit'
import { currentUser } from './user'

/** Only signed-in people get past this, each with their own allowance. */
export const signedIn = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const user = await currentUser()
  if (!user) throw redirect({ to: '/signin' })
  await limit(`user:${user.id}`, 600)
  return next({ context: { user } })
})

/** For what works without an account. */
export const limitedByAddress = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const address = getRequestIP({ xForwardedFor: true }) ?? 'unknown'
  await limit(`address:${address}`, 120)
  return next()
})

/** Keeps the inner workings out of what the browser is told. */
export const plainErrors = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try {
    return await next()
  } catch (error) {
    if (isRedirect(error) || isNotFound(error) || error instanceof UserError) throw error
    const setup = error instanceof SetupError ? error : explainDatabaseError(error)
    console.error('[openlet]', setup ? setup.message : error)
    // Without the cause, which would travel to the browser.
    // eslint-disable-next-line preserve-caught-error
    throw new Error(
      setup
        ? setup.message
        : error instanceof ZodError
          ? 'Something in that form is too long or missing.'
          : 'Something went wrong. Try again.',
    )
  }
})

let saidSo = false

/** Without its settings Openlet can do nothing, so it says which are missing. */
export const setupCheck = createMiddleware().server(async ({ next }) => {
  const problems = findSettingProblems()
  if (problems.length === 0) return next()
  if (!saidSo) console.error(['[openlet] Not set up yet:', ...problems].join('\n  '))
  saidSo = true
  return new Response(setupPage(problems), {
    status: 503,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  })
})

export const securityHeaders = createMiddleware().server(async ({ next, request }) => {
  const nonce = crypto.randomUUID()
  const result = await next({ context: { nonce } })
  const { headers } = result.response
  headers.set('x-content-type-options', 'nosniff')
  headers.set('x-frame-options', 'DENY')
  headers.set('referrer-policy', 'strict-origin-when-cross-origin')
  headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()')
  // The development server injects scripts of its own.
  if (import.meta.env.PROD)
    headers.set(
      'content-security-policy',
      [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}'`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join('; '),
    )
  const forwarded = request.headers.get('x-forwarded-proto')
  if (forwarded === 'https' || request.url.startsWith('https:'))
    headers.set('strict-transport-security', 'max-age=31536000')
  return result
})
