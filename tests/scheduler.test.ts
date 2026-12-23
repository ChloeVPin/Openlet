import { describe, expect, it } from 'vitest'
import { GRADES, type Grade } from '../src/lib/grades'
import { previewIntervals, review, type Progress } from '../src/lib/scheduler'
import { formatDue, formatInterval } from '../src/lib/time'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** Answers a card each time it is due, and gives back how long each wait was. */
async function waits(grades: Grade[]) {
  let now = new Date('2026-01-01T09:00:00Z')
  let progress: Progress | null = null
  const result: number[] = []
  for (const grade of grades) {
    progress = await review(progress, grade, now)
    result.push(progress.dueAt!.getTime() - now.getTime())
    now = progress.dueAt!
  }
  return { waits: result, progress: progress! }
}

describe('a new card', () => {
  it('comes back in minutes, or in days when it was easy', async () => {
    const { again, hard, good, easy } = await previewIntervals(null, new Date())
    expect(again).toBe(MINUTE)
    expect(hard).toBeGreaterThan(again)
    expect(good).toBe(10 * MINUTE)
    expect(hard).toBeLessThan(good)
    expect(easy).toBe(8 * DAY)
  })
})

describe('answering Good each time', () => {
  it('makes every wait longer than the one before', async () => {
    const { waits: all } = await waits(['good', 'good', 'good', 'good', 'good', 'good'])
    for (let i = 1; i < all.length; i++) expect(all[i]).toBeGreaterThan(all[i - 1]!)
    expect(all[1]).toBeGreaterThanOrEqual(DAY)
    expect(all[5]).toBeGreaterThan(100 * DAY)
  })
})

describe('forgetting a card', () => {
  it('brings it back within minutes, and then sooner than before', async () => {
    const before = await waits(['good', 'good', 'good', 'good'])
    const lapse = await waits(['good', 'good', 'good', 'good', 'again'])
    expect(lapse.progress).toMatchObject({ state: 3, lapses: 1, reps: 5 })
    expect(lapse.waits[4]).toBeLessThanOrEqual(10 * MINUTE)

    const after = await waits(['good', 'good', 'good', 'good', 'again', 'good'])
    expect(after.progress.state).toBe(2)
    expect(after.waits[5]).toBeGreaterThanOrEqual(DAY)
    expect(after.waits[5]).toBeLessThan(before.waits[3]!)
  })
})

describe('the buttons', () => {
  it('say exactly what an answer does', async () => {
    const { progress } = await waits(['good', 'good', 'hard'])
    const now = new Date(progress.dueAt!.getTime() + 3 * DAY)
    const said = await previewIntervals(progress, now)
    for (const grade of GRADES)
      expect((await review(progress, grade, now)).dueAt!.getTime() - now.getTime()).toBe(
        said[grade],
      )
    expect(said.again).toBeLessThan(said.hard)
    expect(said.hard).toBeLessThan(said.good)
    expect(said.good).toBeLessThan(said.easy)
  })

  it.each([
    [20_000, '1 min'],
    [10 * MINUTE, '10 min'],
    [DAY, '1 day'],
    [8 * DAY, '8 days'],
    [46 * DAY, '2 months'],
    [365 * DAY, '1 year'],
    [550 * DAY, '1.5 years'],
  ])('put %d ms in few words: %s', (ms, text) => expect(formatInterval(ms)).toBe(text))
})

it('says when the next card is due, by the calendar', () => {
  const now = new Date(2026, 0, 1, 22, 0)
  expect(formatDue(new Date(2026, 0, 1, 22, 10), now)).toBe('in 10 min')
  expect(formatDue(new Date(2026, 0, 1, 23, 30), now)).toBe('later today')
  expect(formatDue(new Date(2026, 0, 2, 1, 0), now)).toBe('tomorrow')
  expect(formatDue(new Date(2026, 0, 4, 1, 0), now)).toBe('in 3 days')
})
