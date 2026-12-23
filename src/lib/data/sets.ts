import { and, asc, count, desc, eq, exists, inArray, or, sql } from 'drizzle-orm'
import type { Database } from '../db'
import { cardProgress, cards, folders, folderSets, sets } from '../db/schema'
import { isDue } from './study'

export type CardInput = { id?: string; term: string; definition: string }

export type SetSummary = {
  id: string
  title: string
  subject: string
  cover: string
  cardCount: number
  /** Cards whose time has come. */
  due: number
  /** Cards never studied. */
  fresh: number
  isOwner: boolean
}

type SetDetails = { title: string; description: string; subject: string }

const summary = (userId: string, now: Date) => ({
  id: sets.id,
  title: sets.title,
  subject: sets.subject,
  cover: sets.cover,
  cardCount: count(cards.id),
  due: sql<number>`(count(*) filter (where ${isDue(now)}))::int`,
  fresh: sql<number>`(count(${cards.id}) filter (where ${cardProgress.dueAt} is null))::int`,
  isOwner: sql<boolean>`${sets.userId} = ${userId}`,
})

const progressOf = (userId: string) =>
  and(eq(cardProgress.cardId, cards.id), eq(cardProgress.userId, userId))

const canRead = (userId: string) => or(eq(sets.userId, userId), eq(sets.visibility, 'public'))

/** Your own sets, and public ones by others that you have started. */
export async function listLibrary(db: Database, userId: string, now = new Date()) {
  const started = exists(
    db
      .select({ one: sql`1` })
      .from(cardProgress)
      .innerJoin(cards, eq(cards.id, cardProgress.cardId))
      .where(and(eq(cards.setId, sets.id), eq(cardProgress.userId, userId))),
  )
  return db
    .select(summary(userId, now))
    .from(sets)
    .leftJoin(cards, eq(cards.setId, sets.id))
    .leftJoin(cardProgress, progressOf(userId))
    .where(or(eq(sets.userId, userId), and(eq(sets.visibility, 'public'), started)))
    .groupBy(sets.id)
    .orderBy(
      desc(sql`greatest(${sets.updatedAt}, max(${cardProgress.lastReviewAt}))`),
      asc(sets.id),
    )
}

export async function listPublicSets(db: Database, userId: string, now = new Date()) {
  return db
    .select(summary(userId, now))
    .from(sets)
    .leftJoin(cards, eq(cards.setId, sets.id))
    .leftJoin(cardProgress, progressOf(userId))
    .where(eq(sets.visibility, 'public'))
    .groupBy(sets.id)
    .orderBy(desc(sets.updatedAt), asc(sets.id))
    .limit(100)
}

export async function listFolderSets(
  db: Database,
  userId: string,
  folderId: string,
  now = new Date(),
) {
  return db
    .select(summary(userId, now))
    .from(folderSets)
    .innerJoin(sets, eq(sets.id, folderSets.setId))
    .leftJoin(cards, eq(cards.setId, sets.id))
    .leftJoin(cardProgress, progressOf(userId))
    .where(and(eq(folderSets.folderId, folderId), canRead(userId)))
    .groupBy(sets.id)
    .orderBy(desc(sets.updatedAt), asc(sets.id))
}

/** To pick from. */
export async function listOwnTitles(db: Database, userId: string) {
  return db
    .select({ id: sets.id, title: sets.title })
    .from(sets)
    .where(eq(sets.userId, userId))
    .orderBy(asc(sets.title), asc(sets.id))
}

/** A set with its cards, if this person may see it. */
export async function readSet(db: Database, userId: string, setId: string, now = new Date()) {
  const [set] = await db
    .select()
    .from(sets)
    .where(and(eq(sets.id, setId), canRead(userId)))
  if (!set) return null

  const cardList = await db
    .select({
      id: cards.id,
      term: cards.term,
      definition: cards.definition,
      isStarred: sql<boolean>`coalesce(${cardProgress.isStarred}, false)`,
      stability: sql<number>`coalesce(${cardProgress.stability}, 0)`,
      isDue: sql<boolean>`coalesce(${isDue(now)}, false)`,
      isNew: sql<boolean>`${cardProgress.dueAt} is null`,
    })
    .from(cards)
    .leftJoin(cardProgress, progressOf(userId))
    .where(eq(cards.setId, setId))
    .orderBy(asc(cards.position), asc(cards.id))

  const inFolders = await db
    .select({ id: folderSets.folderId })
    .from(folderSets)
    .innerJoin(folders, eq(folders.id, folderSets.folderId))
    .where(and(eq(folderSets.setId, setId), eq(folders.userId, userId)))

  const { userId: ownerId, createdAt: _c, updatedAt: _u, ...details } = set
  return {
    ...details,
    isOwner: ownerId === userId,
    cards: cardList,
    folderIds: inFolders.map((folder) => folder.id),
  }
}

/** What anyone with the link sees. */
export async function readPublicSet(db: Database, setId: string) {
  const [set] = await db
    .select({ id: sets.id, title: sets.title, description: sets.description })
    .from(sets)
    .where(and(eq(sets.id, setId), eq(sets.visibility, 'public')))
  if (!set) return null
  const cardList = await db
    .select({ id: cards.id, term: cards.term, definition: cards.definition })
    .from(cards)
    .where(eq(cards.setId, setId))
    .orderBy(asc(cards.position), asc(cards.id))
  return { ...set, cards: cardList }
}

const newCards = (setId: string, input: CardInput[]) =>
  input.map((card, position) => ({
    id: crypto.randomUUID(),
    setId,
    term: card.term,
    definition: card.definition,
    position,
  }))

export async function createSet(
  db: Database,
  userId: string,
  { cards: input, ...details }: SetDetails & { cover?: string; cards: CardInput[] },
) {
  const id = crypto.randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(sets).values({ id, userId, ...details })
    if (input.length > 0) await tx.insert(cards).values(newCards(id, input))
  })
  return { id }
}

/**
 * Saves an edited set. A card that comes back with its id stays the same card, so
 * everyone's progress on it stays too. Only the cards named in `removedIds` go:
 * one added from another tab in the meantime is left alone.
 */
export async function updateSet(
  db: Database,
  userId: string,
  setId: string,
  {
    cards: input,
    removedIds,
    ...details
  }: SetDetails & { cards: CardInput[]; removedIds: string[] },
) {
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(sets)
      .set({ ...details, updatedAt: new Date() })
      .where(and(eq(sets.id, setId), eq(sets.userId, userId)))
      .returning({ id: sets.id })
    if (!updated) return false

    const current = await tx.select().from(cards).where(eq(cards.setId, setId))
    const byId = new Map(current.map((card) => [card.id, card]))

    const added: (typeof cards.$inferInsert)[] = []
    const changed: (typeof cards.$inferInsert)[] = []
    input.forEach(({ id, term, definition }, position) => {
      const before = id ? byId.get(id) : undefined
      if (!before) {
        added.push({ id: crypto.randomUUID(), setId, term, definition, position })
        return
      }
      if (before.term !== term || before.definition !== definition || before.position !== position)
        changed.push({ id: before.id, setId, term, definition, position })
    })

    if (removedIds.length > 0)
      await tx.delete(cards).where(and(eq(cards.setId, setId), inArray(cards.id, removedIds)))
    if (changed.length > 0)
      await tx
        .insert(cards)
        .values(changed)
        .onConflictDoUpdate({
          target: cards.id,
          set: {
            term: sql`excluded.term`,
            definition: sql`excluded.definition`,
            position: sql`excluded.position`,
          },
        })
    if (added.length > 0) await tx.insert(cards).values(added)
    return true
  })
}

/** Changes a set's cover or who can see it. */
export async function patchSet(
  db: Database,
  userId: string,
  setId: string,
  patch: { cover?: string; visibility?: 'private' | 'public' },
) {
  const updated = await db
    .update(sets)
    .set(patch)
    .where(and(eq(sets.id, setId), eq(sets.userId, userId)))
    .returning({ id: sets.id })
  return updated.length > 0
}

export async function deleteSet(db: Database, userId: string, setId: string) {
  const deleted = await db
    .delete(sets)
    .where(and(eq(sets.id, setId), eq(sets.userId, userId)))
    .returning({ id: sets.id })
  return deleted.length > 0
}

/** Your own copy of a set you can see, to edit as you like. */
export async function copySet(db: Database, userId: string, setId: string) {
  const original = await readSet(db, userId, setId)
  if (!original) return null
  const { title, description, subject, cover } = original
  return createSet(db, userId, { title, description, subject, cover, cards: original.cards })
}
