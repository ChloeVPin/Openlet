import { db } from '../db'
import { withinLimit } from '../db/rate-limit'
import { UserError } from '../user-error'

/** Lets `max` of something through each minute. */
export async function limit(key: string, max: number) {
  if (!(await withinLimit(db(), key, max, 60_000)))
    throw new UserError('That was a lot at once. Wait a minute, then try again.')
}

/** So nobody can guess at one account's password from many addresses. */
export const limitTries = (email: string) => limit(`email:${email.toLowerCase()}`, 10)
