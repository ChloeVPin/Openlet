import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import * as folderData from '../src/lib/data/folders'
import * as setData from '../src/lib/data/sets'
import * as studyData from '../src/lib/data/study'
import { cardProgress, cards, profiles, sets } from '../src/lib/db/schema'
import { openDatabase } from './support/database'

const DAY = 24 * 60 * 60_000
const NOW = new Date('2026-01-01T09:00:00Z')

let open: Awaited<ReturnType<typeof openDatabase>>
let db: typeof open.db
beforeAll(async () => {
  open = await openDatabase()
  db = open.db
})
afterAll(() => open.close())
beforeEach(async () => void (await db.delete(sets)))

const details = { title: 'Capitals', description: '', subject: '' }

/** A set of Ada's with these terms. */
async function makeSet(terms: string[], visibility: 'private' | 'public' = 'private') {
  const { id } = await setData.createSet(db, 'ada', {
    ...details,
    cards: terms.map((term) => ({ term, definition: `${term}?` })),
  })
  if (visibility === 'public') await setData.patchSet(db, 'ada', id, { visibility })
  const cards = (await setData.readSet(db, 'ada', id))!.cards
  return { id, cards }
}

const rate = (
  userId: string,
  cardId: string,
  grade: 'again' | 'hard' | 'good' | 'easy',
  seenReps = 0,
  now = NOW,
) => studyData.rateCard(db, userId, { cardId, grade, seenReps }, now)

const progress = (cardId: string) =>
  db.select().from(cardProgress).where(eq(cardProgress.cardId, cardId))

describe('editing a set', () => {
  it('keeps what was learned about the cards that stay', async () => {
    const { id, cards: before } = await makeSet(['Mali', 'Ghana', 'Kenya'])
    const [mali, ghana, kenya] = before
    await rate('ada', mali!.id, 'easy')
    await studyData.starCard(db, 'ada', { cardId: kenya!.id, isStarred: true })
    const learned = await progress(mali!.id)

    await setData.updateSet(db, 'ada', id, {
      ...details,
      title: 'Capitals of Africa',
      cards: [
        { term: 'Togo', definition: 'Lomé' },
        { id: kenya!.id, term: 'Kenya', definition: 'Nairobi' },
        { id: mali!.id, term: 'Mali', definition: 'Bamako' },
      ],
      removedIds: [ghana!.id],
    })

    const after = (await setData.readSet(db, 'ada', id, NOW))!
    expect(after.title).toBe('Capitals of Africa')
    expect(after.cards.map((card) => [card.term, card.definition])).toEqual([
      ['Togo', 'Lomé'],
      ['Kenya', 'Nairobi'],
      ['Mali', 'Bamako'],
    ])
    expect(after.cards[2]!.id).toBe(mali!.id)
    expect(after.cards[1]!.isStarred).toBe(true)
    expect(await progress(mali!.id)).toEqual(learned)
  })

  it('leaves alone a card that was added from elsewhere meanwhile', async () => {
    const { id, cards: seen } = await makeSet(['Mali'])
    await db.insert(cards).values({ id: 'late', setId: id, term: 'Chad', position: 9 })
    await setData.updateSet(db, 'ada', id, { ...details, cards: seen, removedIds: [] })
    expect((await setData.readSet(db, 'ada', id))!.cards).toHaveLength(2)
  })

  it('cannot take or change cards of another set', async () => {
    const one = await makeSet(['Mali'])
    const two = await makeSet(['Ghana'])
    await setData.updateSet(db, 'ada', two.id, {
      ...details,
      cards: [{ id: one.cards[0]!.id, term: 'stolen', definition: '' }],
      removedIds: [one.cards[0]!.id],
    })
    const first = (await setData.readSet(db, 'ada', one.id))!.cards
    expect(first.map((card) => [card.id, card.term])).toEqual([[one.cards[0]!.id, 'Mali']])
  })

  it('is for its owner only', async () => {
    const { id } = await makeSet(['Mali'], 'public')
    const change = { ...details, title: 'Mine now', cards: [], removedIds: [] }
    expect(await setData.updateSet(db, 'ben', id, change)).toBe(false)
    expect(await setData.patchSet(db, 'ben', id, { visibility: 'private' })).toBe(false)
    expect(await setData.deleteSet(db, 'ben', id)).toBe(false)
    expect((await setData.readSet(db, 'ada', id))!.title).toBe('Capitals')
  })

  it('holds two thousand cards', async () => {
    const { id, cards: many } = await makeSet(Array.from({ length: 2000 }, (_, i) => `Card ${i}`))
    const cards = many.map((card) => ({ ...card, definition: 'changed' })).reverse()
    await setData.updateSet(db, 'ada', id, { ...details, cards, removedIds: [] })
    const after = (await setData.readSet(db, 'ada', id))!.cards
    expect(after[0]).toMatchObject({ term: 'Card 1999', definition: 'changed' })
    expect(after).toHaveLength(2000)
  })
})

describe('two people studying the same public set', () => {
  it('each have their own progress and stars', async () => {
    const { id, cards: list } = await makeSet(['Mali'], 'public')
    const cardId = list[0]!.id
    await rate('ada', cardId, 'easy')
    await rate('ben', cardId, 'again')
    await studyData.starCard(db, 'ben', { cardId, isStarred: true })

    const rows = Object.fromEntries((await progress(cardId)).map((row) => [row.userId, row]))
    expect(rows.ada).toMatchObject({ reps: 1, state: 2, isStarred: false })
    expect(rows.ben).toMatchObject({ reps: 1, state: 1, isStarred: true })
    expect(rows.ada!.dueAt!.getTime() - NOW.getTime()).toBe(8 * DAY)

    const library = await setData.listLibrary(db, 'ben', NOW)
    expect(library).toMatchObject([{ id, isOwner: false }])
  })

  it('stops when the set is made private again', async () => {
    const { id, cards: list } = await makeSet(['Mali'], 'public')
    await rate('ben', list[0]!.id, 'again')
    await setData.patchSet(db, 'ada', id, { visibility: 'private' })

    expect(await rate('ben', list[0]!.id, 'good', 1)).toBeNull()
    expect(await setData.readSet(db, 'ben', id)).toBeNull()
    expect(await setData.readPublicSet(db, id)).toBeNull()
    expect(await setData.listLibrary(db, 'ben')).toEqual([])
    const later = new Date(NOW.getTime() + DAY)
    expect((await studyData.readQueue(db, 'ben', { now: later })).cards).toEqual([])
  })
})

describe('answers', () => {
  it('are counted once, however often they arrive', async () => {
    const { cards: list } = await makeSet(['Mali'])
    const cardId = list[0]!.id
    const all = await Promise.all([1, 2, 3].map(() => rate('ada', cardId, 'good', 0)))
    expect(all.map((saved) => saved!.reps)).toEqual([1, 1, 1])
    expect(await progress(cardId)).toMatchObject([{ reps: 1 }])
  })

  it('move a card out of the queue until it is due', async () => {
    const { id, cards: list } = await makeSet(['Mali', 'Ghana'])
    const first = await studyData.readQueue(db, 'ada', { setId: id, now: NOW })
    expect(first).toMatchObject({ kind: 'new', cards: [{ term: 'Mali' }, { term: 'Ghana' }] })

    await rate('ada', list[0]!.id, 'easy')
    const next = await studyData.readQueue(db, 'ada', { now: NOW })
    expect(next.cards.map((card) => card.term)).toEqual(['Ghana'])
    expect(await studyData.readNextDue(db, 'ada', id, NOW)).toEqual(
      new Date(NOW.getTime() + 8 * DAY),
    )

    // Due at nine, so already there for someone who starts a little earlier.
    const morning = new Date(NOW.getTime() + 8 * DAY - 60 * 60_000)
    const due = await studyData.readQueue(db, 'ada', { now: morning })
    expect(due).toMatchObject({ kind: 'due', cards: [{ term: 'Mali', reps: 1 }] })
    const [summary] = await setData.listLibrary(db, 'ada', morning)
    expect(summary).toMatchObject({ cardCount: 2, due: 1, fresh: 1 })
  })
})

describe('the library', () => {
  it('lists each set once and empty ones too', async () => {
    const { id } = await makeSet(['Mali', 'Ghana'], 'public')
    const empty = await makeSet([])
    const library = await setData.listLibrary(db, 'ada')
    expect(library.map((set) => set.id).sort()).toEqual([id, empty.id].sort())
    expect(library.find((set) => set.id === empty.id)).toMatchObject({
      cardCount: 0,
      due: 0,
      fresh: 0,
    })
    expect(await setData.listPublicSets(db, 'ben')).toMatchObject([{ id, isOwner: false }])
  })

  it('saves a copy that is your own', async () => {
    const { id } = await makeSet(['Mali'], 'public')
    const copy = (await setData.copySet(db, 'ben', id))!
    expect(await setData.readSet(db, 'ben', copy.id)).toMatchObject({
      isOwner: true,
      visibility: 'private',
      cards: [{ term: 'Mali', definition: 'Mali?' }],
    })
  })

  it('keeps folders and other people’s sets apart', async () => {
    const { id: setId } = await makeSet(['Mali'])
    const { id: folderId } = await folderData.createFolder(db, 'ada', {
      name: 'Exam',
      description: '',
    })
    const add = { folderId, setId, isIn: true }
    expect(await folderData.setInFolder(db, 'ben', add)).toBe(false)
    expect(await folderData.setInFolder(db, 'ada', add)).toBe(true)
    expect(await folderData.setInFolder(db, 'ada', add)).toBe(true)
    expect(await setData.listFolderSets(db, 'ada', folderId)).toHaveLength(1)
    expect(await folderData.readFolder(db, 'ben', folderId)).toBeNull()
    expect(await folderData.deleteFolder(db, 'ada', folderId)).toBe(true)
    expect(await setData.readSet(db, 'ada', setId)).not.toBeNull()
  })

  it('goes when the person does', async () => {
    await db.insert(profiles).values({ id: 'cleo' })
    const { id } = await setData.createSet(db, 'cleo', { ...details, cards: [] })
    await db.delete(profiles).where(eq(profiles.id, 'cleo'))
    expect(await db.select().from(sets).where(eq(sets.id, id))).toEqual([])
  })
})
