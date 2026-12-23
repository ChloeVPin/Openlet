import { describe, expect, it } from 'vitest'
import { answersMatch } from '../src/lib/answers'
import { buildBoard, buildTest } from '../src/lib/questions'

const card = (id: string, term: string, definition: string) => ({
  id,
  term,
  definition,
  stability: 0,
})

/** The same numbers every time. */
function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

describe('typed answers', () => {
  it.each([
    ['nairobi', 'Nairobi'],
    ['  the  Town hall. ', 'the town hall'],
    ['mitocondrion', 'Mitochondrion'],
    ['≠', '≠'],
    ['東京', '東京'],
  ])('%j counts as %j', (typed, correct) => expect(answersMatch(typed, correct)).toBe(true))

  it.each([
    ['', 'Nairobi'],
    ['cat', 'car'],
    ['1945', '1946'],
    ['1.5', '15'],
    ['=', '≠'],
    ['Lusaka', 'Kampala'],
  ])('%j does not count as %j', (typed, correct) =>
    expect(answersMatch(typed, correct)).toBe(false),
  )
})

describe('a test', () => {
  const cards = [
    card('1', 'sin 30°', '1/2'),
    card('2', 'cos 60°', '1/2'),
    card('3', 'tan 45°', '1'),
    card('4', 'sin 90°', '1'),
    card('5', 'cos 90°', '0'),
    card('6', 'empty', ''),
  ]

  it('never offers the right answer as a wrong one', () => {
    for (let seed = 1; seed < 300; seed++)
      for (const question of buildTest(cards, random(seed))) {
        expect(question.cardId).not.toBe('6')
        if (question.type === 'choice')
          expect(new Set(question.options).size).toBe(question.options.length)
        if (question.type === 'true-false')
          expect(question.shown === question.definition).toBe(question.answer === 'True')
      }
  })
})

describe('a matching board', () => {
  it('never shows two cards that share a side', () => {
    const cards = [
      card('1', 'a', 'x'),
      card('2', 'b', 'X '),
      card('3', 'a', 'y'),
      card('4', 'c', 'c'),
      card('5', 'd', ''),
      card('6', 'e', 'z'),
    ]
    for (let seed = 1; seed < 100; seed++) {
      const board = buildBoard(cards, random(seed))
      const sides = new Set(board.map((tile) => `${tile.id} ${tile.text.trim().toLowerCase()}`))
      const texts = [...sides].map((side) => side.slice(2))
      const ids = new Set(board.map((tile) => tile.id))
      expect(board).toHaveLength(ids.size * 2)
      expect(new Set(texts).size).toBe(texts.length)
    }
  })
})
