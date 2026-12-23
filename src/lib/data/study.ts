import { and, asc, eq, isNull, lte, not, or } from 'drizzle-orm'
import type { Database } from '../db'
import { cardProgress, cards, sets } from '../db/schema'
import type { Grade } from '../grades'
import { previewIntervals, review } from '../scheduler'

/** How many cards one session holds. */
export const SESSION_SIZE = { due: 200, fresh: 20 }

/**
 * A card scheduled in days counts as due half a day early. Otherwise someone who
 * studies at nine every morning would find nothing at five to nine.
 */
export const EARLY_MS = 12 * 60 * 60 * 1000

export function isDue(now: Date) {
  const early = new Date(now.getTime() + EARLY_MS)
  return or(
    lte(cardProgress.dueAt, now),
    and(eq(cardProgress.state, 2), lte(cardProgress.dueAt, early)),
  )!
}

const progressOf = (userId: string) =>
  and(eq(cardProgress.cardId, cards.id), eq(cardProgress.userId, userId))

const canRead = (userId: string) => or(eq(sets.userId, userId), eq(sets.visibility, 'public'))

/**
 * The cards to study now: the ones that are due, longest waiting first. With none
 * due, new ones. Across the whole library, or in one set.
 */
export async function readQueue(
  db: Database,
  userId: string,
  { setId, limit, now = new Date() }: { setId?: string; limit?: number; now?: Date } = {},
) {
  const columns = {
    id: cards.id,
    term: cards.term,
    definition: cards.definition,
    setTitle: sets.title,
    progress: cardProgress,
  }
  const scope = setId ? and(eq(sets.id, setId), canRead(userId)) : canRead(userId)

  let kind: 'due' | 'new' = 'due'
  let rows = await db
    .select(columns)
    .from(cards)
    .innerJoin(sets, eq(sets.id, cards.setId))
    .leftJoin(cardProgress, progressOf(userId))
    .where(and(scope, isDue(now)))
    .orderBy(asc(cardProgress.dueAt), asc(cards.id))
    .limit(limit ?? SESSION_SIZE.due)

  if (rows.length === 0) {
    kind = 'new'
    rows = await db
      .select(columns)
      .from(cards)
      .innerJoin(sets, eq(sets.id, cards.setId))
      .leftJoin(cardProgress, progressOf(userId))
      .where(
        and(
          // Another person's new cards only when their set was asked for.
          setId ? scope : eq(sets.userId, userId),
          isNull(cardProgress.dueAt),
        ),
      )
      .orderBy(asc(sets.createdAt), asc(sets.id), asc(cards.position), asc(cards.id))
      .limit(limit ?? SESSION_SIZE.fresh)
  }

  return {
    kind,
    cards: await Promise.all(
      rows.map(async ({ progress, ...card }) => ({
        ...card,
        isStarred: progress?.isStarred ?? false,
        reps: progress?.reps ?? 0,
        intervals: await previewIntervals(progress, now),
      })),
    ),
  }
}

export type StudyCard = Awaited<ReturnType<typeof readQueue>>['cards'][number]

/** When the next card that is not due yet will be. */
export async function readNextDue(db: Database, userId: string, setId?: string, now = new Date()) {
  const [row] = await db
    .select({ dueAt: cardProgress.dueAt })
    .from(cardProgress)
    .innerJoin(cards, eq(cards.id, cardProgress.cardId))
    .innerJoin(sets, eq(sets.id, cards.setId))
    .where(
      and(
        eq(cardProgress.userId, userId),
        canRead(userId),
        setId ? eq(sets.id, setId) : undefined,
        not(isDue(now)),
      ),
    )
    .orderBy(asc(cardProgress.dueAt))
    .limit(1)
  return row?.dueAt ?? null
}

/**
 * Saves one answer. `seenReps` is how many reviews the person's screen knew of.
 * When the database already holds more, this answer arrived before (a retry, or a
 * second tab), and is not counted twice.
 */
export async function rateCard(
  db: Database,
  userId: string,
  { cardId, grade, seenReps }: { cardId: string; grade: Grade; seenReps: number },
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const [card] = await tx
      .select({ id: cards.id })
      .from(cards)
      .innerJoin(sets, eq(sets.id, cards.setId))
      .where(and(eq(cards.id, cardId), canRead(userId)))
    if (!card) return null

    // The row has to exist before it can be locked.
    await tx.insert(cardProgress).values({ userId, cardId }).onConflictDoNothing()
    const mine = and(eq(cardProgress.userId, userId), eq(cardProgress.cardId, cardId))
    const [before] = await tx.select().from(cardProgress).where(mine).for('update')

    let after = before!
    if (before!.reps === seenReps) {
      const next = await review(before, grade, now)
      await tx.update(cardProgress).set(next).where(mine)
      after = { ...before!, ...next }
    }
    return { reps: after.reps, intervals: await previewIntervals(after, now) }
  })
}

/** Stars are yours alone, like progress. */
export async function starCard(
  db: Database,
  userId: string,
  { cardId, isStarred }: { cardId: string; isStarred: boolean },
) {
  const [card] = await db
    .select({ id: cards.id })
    .from(cards)
    .innerJoin(sets, eq(sets.id, cards.setId))
    .where(and(eq(cards.id, cardId), canRead(userId)))
  if (!card) return false
  await db
    .insert(cardProgress)
    .values({ userId, cardId, isStarred })
    .onConflictDoUpdate({
      target: [cardProgress.userId, cardProgress.cardId],
      set: { isStarred },
    })
  return true
}
