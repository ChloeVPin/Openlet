import { getRequest } from '@tanstack/react-start/server'
import { isAuthRetryableFetchError, type User } from '@supabase/supabase-js'
import { eq } from 'drizzle-orm'
import { db } from '../db'
import { profiles } from '../db/schema'
import { supabaseAuth, unreachable } from './supabase'

export type SessionUser = { id: string; name: string; email: string }

const known = new WeakMap<Request, Promise<SessionUser | null>>()

/**
 * Who is asking. Supabase checks the session each time; a page that asks twice in
 * one request gets the same answer.
 */
export function currentUser(): Promise<SessionUser | null> {
  const request = getRequest()
  let user = known.get(request)
  if (!user) known.set(request, (user = loadUser()))
  return user
}

async function loadUser() {
  const { data, error } = await supabaseAuth().getUser()
  if (isAuthRetryableFetchError(error)) throw unreachable()
  return data.user ? withProfile(data.user) : null
}

/** Everything a person makes hangs off their profile, so it has to exist first. */
async function withProfile({ id, email = '', user_metadata }: User): Promise<SessionUser> {
  const [profile] = await db()
    .select({ name: profiles.name })
    .from(profiles)
    .where(eq(profiles.id, id))
  if (profile) return { id, email, name: profile.name }

  const name = String(user_metadata?.full_name ?? user_metadata?.name ?? '').slice(0, 200)
  await db().insert(profiles).values({ id, name }).onConflictDoNothing()
  return { id, email, name }
}
