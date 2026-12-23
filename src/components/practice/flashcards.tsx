import { useEffect, useState } from 'react'
import { shuffle } from '../../lib/questions'
import { Flashcard, SpeakButton } from '../flashcard'
import { Icon } from '../icons'
import { StudyFrame } from '../study-frame'
import { Button } from '../ui/button'
import { PracticeEnd, type PracticeProps } from './shared'

/** Every card once, forwards and backwards. */
export function Flashcards({ setId, cards, onAgain }: PracticeProps) {
  const [order, setOrder] = useState(cards)
  const [isShuffled, setIsShuffled] = useState(false)
  const [isSwapped, setIsSwapped] = useState(false)
  const [index, setIndex] = useState(0)
  const [turned, setTurned] = useState(false)
  const card = order[index]

  function go(to: number) {
    setIndex(Math.max(0, Math.min(order.length, to)))
    setTurned(false)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.key === 'ArrowLeft') go(index - 1)
      if (event.key === 'ArrowRight') go(index + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const sides = card && {
    front: isSwapped ? card.definition || 'No definition yet' : card.term,
    back: isSwapped ? card.term : card.definition,
  }

  return (
    <StudyFrame
      title="Flashcards"
      setId={setId}
      progress={index / order.length}
      label={card && `${index + 1} of ${order.length}`}
      tools={
        card && (
          <div className="-ml-2 flex">
            <Button
              look="plain"
              size="icon"
              aria-label="Shuffle"
              aria-pressed={isShuffled}
              className={isShuffled ? 'text-blue hover:text-blue-deep' : ''}
              onClick={() => {
                setOrder(isShuffled ? cards : shuffle(cards))
                setIsShuffled(!isShuffled)
                go(0)
              }}
            >
              <Icon name="shuffle" />
            </Button>
            <Button
              look="plain"
              size="icon"
              aria-label="Definition first"
              aria-pressed={isSwapped}
              className={isSwapped ? 'text-blue hover:text-blue-deep' : ''}
              onClick={() => {
                setIsSwapped(!isSwapped)
                setTurned(false)
              }}
            >
              <Icon name="swap" />
            </Button>
          </div>
        )
      }
    >
      {sides ? (
        <>
          <Flashcard
            key={`${card.id} ${isSwapped}`}
            {...sides}
            turned={turned}
            onTurn={() => setTurned(!turned)}
            tools={<SpeakButton text={turned ? sides.back : sides.front} />}
          />
          <p aria-live="polite" className="sr-only">
            {turned ? sides.back : sides.front}
          </p>
          <div className="flex h-16 shrink-0 gap-2 sm:gap-3">
            <Button
              look="quiet"
              aria-label="Previous card"
              disabled={index === 0}
              onClick={() => go(index - 1)}
              className="h-auto w-16 rounded-panel px-0 pointer-coarse:h-auto"
            >
              <Icon name="left" />
            </Button>
            <Button
              autoFocus
              size="large"
              onClick={() => (turned ? go(index + 1) : setTurned(true))}
              className="h-auto flex-1 px-2"
            >
              {turned ? 'Next card' : 'Show answer'}
            </Button>
            <Button
              look="quiet"
              aria-label="Next card"
              onClick={() => go(index + 1)}
              className="h-auto w-16 rounded-panel px-0 pointer-coarse:h-auto"
            >
              <Icon name="right" />
            </Button>
          </div>
        </>
      ) : (
        <PracticeEnd setId={setId} title="That was every card" onAgain={onAgain} />
      )}
    </StudyFrame>
  )
}
