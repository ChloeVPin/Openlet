import type { Pair } from './parsers'

export type Question = { cardId: string; prompt: string; answer: string } & (
  | { type: 'choice'; options: string[] }
  | { type: 'true-false'; shown: string; definition: string }
  | { type: 'written' }
)

type Card = Pair & { id: string }

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** Cards that can be asked about: both sides have to say something. */
export const askable = <T extends Pair>(cards: readonly T[]) =>
  cards.filter((card) => card.term && card.definition)

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** One question per card, the ones you know least first. */
export function buildTest(
  cards: readonly (Card & { stability: number })[],
  random = Math.random,
): Question[] {
  const usable = askable(cards)
  return shuffle(usable, random)
    .sort((a, b) => a.stability - b.stability)
    .map((card) => {
      const { id: cardId, term: prompt, definition: answer } = card
      // Two cards may share a definition. It must not turn up as a wrong answer.
      const others: string[] = []
      for (const { definition } of shuffle(usable, random))
        if (!same(definition, answer) && !others.some((other) => same(other, definition)))
          others.push(definition)

      const roll = random()
      if (roll < 0.3 && others.length >= 1) {
        const isTrue = random() < 0.5
        const shown = isTrue ? answer : others[0]!
        return {
          type: 'true-false',
          cardId,
          prompt,
          answer: isTrue ? 'True' : 'False',
          shown,
          definition: answer,
        }
      }
      if (roll < 0.7 && others.length >= 3) {
        const options = shuffle([answer, ...others.slice(0, 3)], random)
        return { type: 'choice', cardId, prompt, answer, options }
      }
      return { type: 'written', cardId, prompt, answer }
    })
}

export type Tile = { id: string; text: string; side: 'term' | 'definition' }

/** Up to six cards as loose tiles, no two of them alike. */
export function buildBoard(cards: readonly Card[], random = Math.random) {
  const chosen: Card[] = []
  for (const card of shuffle(askable(cards), random)) {
    if (chosen.length === 6) break
    const texts = [card.term, card.definition]
    const taken = chosen.some((other) =>
      texts.some((text) => same(text, other.term) || same(text, other.definition)),
    )
    if (!taken) chosen.push(card)
  }
  return shuffle(
    chosen.flatMap((card): Tile[] => [
      { id: card.id, text: card.term, side: 'term' },
      { id: card.id, text: card.definition, side: 'definition' },
    ]),
    random,
  )
}
