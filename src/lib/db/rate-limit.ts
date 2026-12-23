import { lt, sql } from 'drizzle-orm'
import type { Database } from './index'
import { rateLimits } from './schema'

/**
 * Counts a request and says whether it is within `max` per `windowMs`.
 *
 * The window starts with the first request and ends when it ends: later requests
 * never move it. One statement does the counting, so requests that arrive
 * together cannot slip past each other.
 */
export async function withinLimit(
  db: Database,
  key: string,
  max: number,
  windowMs: number,
  now = new Date(),
): Promise<boolean> {
  const at = now.toISOString()
  const resetAt = new Date(now.getTime() + windowMs)
  const over = sql`${rateLimits.resetAt} <= ${at}::timestamptz`

  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${over} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${over} then ${resetAt.toISOString()}::timestamptz else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count })

  // A new window is a good moment to clear out the ones that ended.
  if (row!.count === 1) await db.delete(rateLimits).where(lt(rateLimits.resetAt, now))
  return row!.count <= max
}
