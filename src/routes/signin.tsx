import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { paper } from '../components/flashcard'
import { notifyError } from '../components/notice'
import { LogoMark } from '../components/page'
import { Button } from '../components/ui/button'
import { Field, Input } from '../components/ui/input'
import { localPath } from '../lib/local-path'
import {
  createAccount,
  emailSignInLink,
  getSignInOptions,
  signIn,
  startGoogleSignIn,
} from '../lib/session'

const NOTICES = {
  link: 'That link didn’t work here. Sign in with your password, or ask for a new link and open it in this browser.',
  'sign-in-kept':
    'Everything you made here is deleted. Your sign-in itself is kept by Supabase: ask whoever hosts this copy to remove it there.',
}

type Search = { next?: string; notice?: keyof typeof NOTICES }

export const Route = createFileRoute('/signin')({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search.next === 'string' && { next: search.next }),
    ...(Object.hasOwn(NOTICES, String(search.notice)) && {
      notice: search.notice as keyof typeof NOTICES,
    }),
  }),
  beforeLoad: ({ context, search }) => {
    if (context.user) throw redirect({ href: localPath(search.next) })
  },
  loader: () => getSignInOptions(),
  head: () => ({ meta: [{ title: 'Sign in · Openlet' }] }),
  component: SignIn,
})

function SignIn() {
  const { google, signup } = Route.useLoaderData()
  const { next, notice } = Route.useSearch()
  const [isNew, setIsNew] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  // A full page load: the pages behind this one were made for nobody.
  const enter = () => window.location.assign(localPath(next))

  async function attempt(action: () => Promise<void>) {
    setBusy(true)
    setProblem('')
    try {
      await action()
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That didn’t work. Try again.')
    }
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void attempt(async () => {
      if (!isNew) {
        await signIn({ data: { email, password } })
        enter()
      } else if ((await createAccount({ data: { email, password, next } })).signedIn) enter()
      else setSent(`We sent a link to ${email}. Open it in this browser to confirm your address.`)
    })
  }

  const sendLink = () =>
    attempt(async () => {
      if (!/^\S+@\S+$/.test(email)) throw new Error('Type your email first.')
      await emailSignInLink({ data: { email, next } })
      setSent(
        `If ${email} has an account, a link is on its way. Open it in this browser to sign in.`,
      )
    })

  const withGoogle = () =>
    startGoogleSignIn({ data: { next } }).then(
      ({ url }) => window.location.assign(url),
      notifyError,
    )

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-md content-center gap-8 px-4 py-10">
      <header className="grid justify-items-center gap-1 text-center">
        <LogoMark className="mb-3 size-12" />
        <h1 className="text-title font-semibold tracking-[-0.01em]">Openlet</h1>
        <p className="text-balance text-ink-2">
          Flashcards that come back just before you forget them.
        </p>
      </header>

      {notice && !sent && (
        <p className="px-2 text-center text-balance text-ink-2">{NOTICES[notice]}</p>
      )}

      <div className={`${paper} p-6 sm:p-8`}>
        {sent ? (
          <div role="status" className="grid gap-4 py-6 text-center">
            <h2 className="text-large font-semibold">Look in your inbox</h2>
            <p className="text-balance wrap-anywhere text-ink-2">{sent}</p>
            <Button look="plain" onClick={() => setSent('')} className="justify-self-center">
              Back
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            {google && (
              <>
                <Button
                  look="plain"
                  onClick={withGoogle}
                  className="bg-page text-ink hover:bg-shade"
                >
                  <GoogleMark />
                  Continue with Google
                </Button>
                <p className="text-center text-small text-ink-2">or with your email</p>
              </>
            )}
            <Field label="Email">
              {(id) => (
                <Input
                  id={id}
                  type="email"
                  required
                  maxLength={320}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              )}
            </Field>
            <Field label="Password">
              {(id) => (
                <Input
                  id={id}
                  type="password"
                  required
                  minLength={isNew ? 6 : undefined}
                  maxLength={200}
                  autoComplete={isNew ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              )}
            </Field>
            {problem && (
              <p role="alert" className="text-red">
                {problem}
              </p>
            )}
            <Button type="submit" disabled={busy} className="mt-2 h-11">
              {isNew ? 'Create account' : 'Sign in'}
            </Button>
            {!isNew && (
              <Button look="plain" onClick={sendLink} disabled={busy}>
                Email me a link instead
              </Button>
            )}
          </form>
        )}
      </div>

      {signup && !sent && (
        <p className="text-center text-ink-2">
          {isNew ? 'Already have an account?' : 'New here?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsNew(!isNew)
              setProblem('')
            }}
            className="rounded-control font-semibold text-blue hover:text-blue-deep pointer-coarse:py-3"
          >
            {isNew ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      )}
    </main>
  )
}

/** Google asks for its own mark, in its own colors, on this button. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-4.5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  )
}
