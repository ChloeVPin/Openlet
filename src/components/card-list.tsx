import { StarButton } from './flashcard'

type Card = { id: string; term: string; definition: string; isStarred?: boolean }

/** Every card of a set, term beside definition. */
export function CardList({ cards, onStar }: { cards: Card[]; onStar?: (card: Card) => void }) {
  return (
    <ul className="rounded-panel bg-paper px-5">
      {cards.map((card) => (
        <li
          key={card.id}
          className="flex items-start gap-4 border-b border-line py-3.5 [contain-intrinsic-height:auto_52px] [content-visibility:auto] last:border-0"
        >
          <div className="grid min-w-0 flex-1 gap-x-8 gap-y-1 sm:grid-cols-[2fr_3fr]">
            <p dir="auto" className="font-semibold wrap-anywhere whitespace-pre-line">
              {card.term}
            </p>
            <p dir="auto" className="wrap-anywhere whitespace-pre-line text-ink-2">
              {card.definition || 'No definition yet'}
            </p>
          </div>
          {onStar && (
            <div className="-my-2.5 -mr-2.5">
              <StarButton isStarred={card.isStarred ?? false} onClick={() => onStar(card)} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
