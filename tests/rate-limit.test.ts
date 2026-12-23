import { afterAll, beforeAll, expect, it } from 'vitest'
import { withinLimit } from '../src/lib/db/rate-limit'
import { rateLimits } from '../src/lib/db/schema'
import { openDatabase } from './support/database'

let open: Awaited<ReturnType<typeof openDatabase>>
beforeAll(async () => void (open = await openDatabase()))
afterAll(() => open.close())

const START = Date.parse('2026-01-01T00:00:00Z')
const ask = (key: string, second: number) =>
  withinLimit(open.db, key, 3, 60_000, new Date(START + second * 1000))

it('never blocks someone who stays under the limit, however long they go on', async () => {
  // One request every 25 seconds: the window must end, not move along.
  for (let second = 0; second < 600; second += 25) expect(await ask('steady', second)).toBe(true)
})

it('blocks past the limit until the window ends', async () => {
  const answers = [0, 1, 2, 3, 59].map((second) => () => ask('fast', second))
  const seen: boolean[] = []
  for (const answer of answers) seen.push(await answer())
  expect(seen).toEqual([true, true, true, false, false])
  expect(await ask('fast', 60)).toBe(true)
})

it('counts requests that arrive together', async () => {
  const answers = await Promise.all(Array.from({ length: 10 }, () => ask('together', 0)))
  expect(answers.filter(Boolean)).toHaveLength(3)
})

it('forgets windows that ended', async () => {
  await ask('later', 100_000)
  expect((await open.db.select().from(rateLimits)).map((row) => row.key)).toEqual(['later'])
})
