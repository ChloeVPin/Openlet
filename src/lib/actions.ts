import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { COVER_PATTERN } from './covers'
import * as folderData from './data/folders'
import * as setData from './data/sets'
import * as studyData from './data/study'
import { db } from './db'
import { GRADES } from './grades'
import { LIMITS } from './limits'
import { limitedByAddress, signedIn } from './server/middleware'

const id = z.string().min(1).max(100)

/** Nothing there, or not yours: the two look the same from outside. */
function found<T>(value: T | null | false): T {
  if (value === null || value === false) throw notFound()
  return value
}

// ---- Library ----------------------------------------------------------------

export const getLibrary = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .handler(async ({ context: { user } }) => {
    const now = new Date()
    const [sets, folders, queue, nextDue] = await Promise.all([
      setData.listLibrary(db(), user.id, now),
      folderData.listFolders(db(), user.id),
      studyData.readQueue(db(), user.id, { now, limit: 1 }),
      studyData.readNextDue(db(), user.id),
    ])
    return { sets, folders, nextCard: queue.cards[0]?.term ?? null, nextDue }
  })

export const getPublicSets = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .handler(({ context: { user } }) => setData.listPublicSets(db(), user.id))

// ---- Sets -------------------------------------------------------------------

const cardInput = z.object({
  id: id.optional(),
  term: z.string().trim().min(1).max(LIMITS.side),
  definition: z.string().trim().max(LIMITS.side),
})

const setInput = z.object({
  title: z.string().trim().min(1).max(LIMITS.title),
  description: z.string().trim().max(LIMITS.description),
  subject: z.string().trim().max(LIMITS.subject),
  cards: z.array(cardInput).max(LIMITS.cards),
})

export const getSet = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .validator(id)
  .handler(async ({ data, context: { user } }) => {
    const [set, folders, nextDue] = await Promise.all([
      setData.readSet(db(), user.id, data),
      folderData.listFolders(db(), user.id),
      studyData.readNextDue(db(), user.id, data),
    ])
    return { set: found(set), folders, nextDue }
  })

export const getPublicSet = createServerFn({ method: 'GET' })
  .middleware([limitedByAddress])
  .validator(id)
  .handler(async ({ data }) => found(await setData.readPublicSet(db(), data)))

export const createSet = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(setInput)
  .handler(({ data, context: { user } }) => setData.createSet(db(), user.id, data))

export const updateSet = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(setInput.extend({ setId: id, removedIds: z.array(id).max(LIMITS.cards) }))
  .handler(async ({ data: { setId, ...input }, context: { user } }) => {
    found(await setData.updateSet(db(), user.id, setId, input))
  })

export const setVisibility = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(z.object({ setId: id, visibility: z.enum(['private', 'public']) }))
  .handler(async ({ data: { setId, ...patch }, context: { user } }) => {
    found(await setData.patchSet(db(), user.id, setId, patch))
  })

export const setCover = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(z.object({ setId: id, cover: z.string().regex(COVER_PATTERN) }))
  .handler(async ({ data: { setId, ...patch }, context: { user } }) => {
    found(await setData.patchSet(db(), user.id, setId, patch))
  })

export const deleteSet = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(id)
  .handler(async ({ data, context: { user } }) => {
    found(await setData.deleteSet(db(), user.id, data))
  })

export const copySet = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(id)
  .handler(async ({ data, context: { user } }) => found(await setData.copySet(db(), user.id, data)))

// ---- Studying ---------------------------------------------------------------

export const getQueue = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .validator(z.object({ setId: id.optional() }))
  .handler(({ data, context: { user } }) => studyData.readQueue(db(), user.id, data))

export const rateCard = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(z.object({ cardId: id, grade: z.enum(GRADES), seenReps: z.int().min(0) }))
  .handler(({ data, context: { user } }) => studyData.rateCard(db(), user.id, data))

/** What is left once a session ends. */
export const getWhatsLeft = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .validator(z.object({ setId: id.optional() }))
  .handler(async ({ data, context: { user } }) => {
    const [queue, nextDue] = await Promise.all([
      studyData.readQueue(db(), user.id, data),
      studyData.readNextDue(db(), user.id, data.setId),
    ])
    return { kind: queue.kind, count: queue.cards.length, nextDue }
  })

export const starCard = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(z.object({ cardId: id, isStarred: z.boolean() }))
  .handler(async ({ data, context: { user } }) => {
    found(await studyData.starCard(db(), user.id, data))
  })

// ---- Folders ----------------------------------------------------------------

const folderInput = z.object({
  name: z.string().trim().min(1).max(LIMITS.title),
  description: z.string().trim().max(LIMITS.description),
})

export const getFolder = createServerFn({ method: 'GET' })
  .middleware([signedIn])
  .validator(id)
  .handler(async ({ data, context: { user } }) => {
    const folder = found(await folderData.readFolder(db(), user.id, data))
    const [sets, ownSets] = await Promise.all([
      setData.listFolderSets(db(), user.id, data),
      setData.listOwnTitles(db(), user.id),
    ])
    return { folder, sets, ownSets }
  })

export const createFolder = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(folderInput)
  .handler(({ data, context: { user } }) => folderData.createFolder(db(), user.id, data))

export const updateFolder = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(folderInput.extend({ folderId: id }))
  .handler(async ({ data: { folderId, ...input }, context: { user } }) => {
    found(await folderData.updateFolder(db(), user.id, folderId, input))
  })

export const deleteFolder = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(id)
  .handler(async ({ data, context: { user } }) => {
    found(await folderData.deleteFolder(db(), user.id, data))
  })

export const setInFolder = createServerFn({ method: 'POST' })
  .middleware([signedIn])
  .validator(z.object({ folderId: id, setId: id, isIn: z.boolean() }))
  .handler(async ({ data, context: { user } }) => {
    found(await folderData.setInFolder(db(), user.id, data))
  })
