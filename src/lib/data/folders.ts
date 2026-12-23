import { and, asc, count, eq } from 'drizzle-orm'
import type { Database } from '../db'
import { folders, folderSets, sets } from '../db/schema'

export async function listFolders(db: Database, userId: string) {
  return db
    .select({ id: folders.id, name: folders.name, setCount: count(folderSets.setId) })
    .from(folders)
    .leftJoin(folderSets, eq(folderSets.folderId, folders.id))
    .where(eq(folders.userId, userId))
    .groupBy(folders.id)
    .orderBy(asc(folders.name), asc(folders.id))
}

export async function readFolder(db: Database, userId: string, folderId: string) {
  const [folder] = await db
    .select({ id: folders.id, name: folders.name, description: folders.description })
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
  return folder ?? null
}

type FolderInput = { name: string; description: string }

export async function createFolder(db: Database, userId: string, input: FolderInput) {
  const id = crypto.randomUUID()
  await db.insert(folders).values({ id, userId, ...input })
  return { id }
}

export async function updateFolder(
  db: Database,
  userId: string,
  folderId: string,
  input: FolderInput,
) {
  const updated = await db
    .update(folders)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .returning({ id: folders.id })
  return updated.length > 0
}

/** The sets in it stay in the library. */
export async function deleteFolder(db: Database, userId: string, folderId: string) {
  const deleted = await db
    .delete(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .returning({ id: folders.id })
  return deleted.length > 0
}

/** Puts one of your sets in one of your folders, or takes it out. */
export async function setInFolder(
  db: Database,
  userId: string,
  { folderId, setId, isIn }: { folderId: string; setId: string; isIn: boolean },
) {
  if (!(await readFolder(db, userId, folderId))) return false
  if (!isIn) {
    await db
      .delete(folderSets)
      .where(and(eq(folderSets.folderId, folderId), eq(folderSets.setId, setId)))
    return true
  }
  const [set] = await db
    .select({ id: sets.id })
    .from(sets)
    .where(and(eq(sets.id, setId), eq(sets.userId, userId)))
  if (!set) return false
  await db.insert(folderSets).values({ folderId, setId }).onConflictDoNothing()
  return true
}
