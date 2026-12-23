import { useEffect, useRef, useState, type FormEvent } from 'react'
import { answersMatch } from '../../lib/answers'
import { shuffle } from '../../lib/questions'
import { Flashcard } from '../flashcard'
import { Icon } from '../icons'
import { StudyFrame } from '../study-frame'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { PracticeEnd, type PracticeCard, type PracticeProps } from './shared'

/** Type the answer, then see the card turn over. */
export function Write({ setId, cards, onAgain }: PracticeProps) {
  const [order, setOrder] = useState(() => shuffle(cards))
  const [index, setIndex] = useState(0)
  const [missed, setMissed] = useState<PracticeCard[]>([])
  const [isSwapped, setIsSwapped] = useState(false)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<'right' | 'wrong'>()
  const input = useRef<HTMLInputElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const card = order[index]

  useEffect(() => (result ? next : input).current?.focus({ preventScroll: true }), [index, result])

  function start(cards: PracticeCard[]) {
    setOrder(shuffle(cards))
    setIndex(0)
    setMissed([])
    setTyped('')
    setResult(undefined)
  }

  if (!card) {
    const right = order.length - missed.length
    return (
      <StudyFrame title="Write" setId={setId} progress={1}>
        <PracticeEnd
          setId={setId}
          title={`${right} of ${order.length} right`}
          onAgain={onAgain}
          missed={missed.length}
          onMissed={() => start(missed)}
        />
      </StudyFrame>
    )
  }

  const front = isSwapped ? card.definition : card.term
  const back = isSwapped ? card.term : card.definition

  function check(event: FormEvent) {
    event.preventDefault()
    setResult(typed.trim() && answersMatch(typed, back) ? 'right' : 'wrong')
  }

  function move(isRight: boolean) {
    if (!isRight) setMissed([...missed, card!])
    setIndex(index + 1)
    setTyped('')
    setResult(undefined)
  }

  return (
    <StudyFrame
      title="Write"
      setId={setId}
      progress={index / order.length}
      label={`${index + 1} of ${order.length}`}
      tools={
        <Button
          look="plain"
          size="icon"
          aria-label="Definition first"
          aria-pressed={isSwapped}
          className={isSwapped ? '-ml-2 text-blue hover:text-blue-deep' : '-ml-2'}
          onClick={() => {
            setIsSwapped(!isSwapped)
            start(order)
          }}
        >
          <Icon name="swap" />
        </Button>
      }
    >
      <Flashcard
        key={`${card.id} ${isSwapped}`}
        front={front}
        back={back}
        turned={result !== undefined}
      />
      {result ? (
        <div className="flex min-h-16 shrink-0 items-center gap-2 sm:gap-3">
          <p role="status" className="line-clamp-3 min-w-0 flex-1 pl-2 wrap-anywhere">
            {result === 'right' ? (
              <b className="font-semibold">Right</b>
            ) : typed.trim() ? (
              <>
                <span className="text-ink-2">You wrote </span>
                <b className="font-semibold text-red">{typed}</b>
              </>
            ) : (
              <span className="text-ink-2">You left it empty.</span>
            )}
          </p>
          {result === 'wrong' && typed.trim() && (
            <Button look="quiet" onClick={() => move(true)} className="h-14 rounded-panel">
              I was right
            </Button>
          )}
          <Button ref={next} size="large" onClick={() => move(result === 'right')}>
            Next
          </Button>
        </div>
      ) : (
        <form onSubmit={check} className="flex h-16 shrink-0 items-center gap-2 sm:gap-3">
          <Input
            ref={input}
            aria-label={isSwapped ? `Term for: ${front}` : `Definition of ${front}`}
            placeholder={isSwapped ? 'Type the term' : 'Type the definition'}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="h-14 rounded-panel px-5"
          />
          <Button type="submit" size="large">
            {typed.trim() ? 'Check' : 'Skip'}
          </Button>
        </form>
      )}
    </StudyFrame>
  )
}
