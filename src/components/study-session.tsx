import { isRedirect, Link, useBlocker } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { getWhatsLeft, rateCard, starCard } from '../lib/actions'
import type { readQueue, StudyCard } from '../lib/data/study'
import { GRADES, type Grade, type Intervals } from '../lib/grades'
import { formatDue, formatInterval } from '../lib/time'
import { Flashcard, SpeakButton, StarButton } from './flashcard'
import { notifyError } from './notice'
import { StudyEnd, StudyFrame } from './study-frame'
import { Button, buttonClass } from './ui/button'

/** A card that is due again this soon comes back before the session ends. */
const SOON = 20 * 60_000

const LABELS: Record<Grade, string> = { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' }

type Card = Omit<StudyCard, 'intervals'> & { intervals?: Intervals }
type Answer = { cardId: string; grade: Grade; seenReps: number }

export function StudySession({
  queue,
  setId,
  onMore,
}: {
  queue: Awaited<ReturnType<typeof readQueue>>
  setId?: string
  /** Loads the next cards, once this session is over. */
  onMore: () => void
}) {
  const [cards, setCards] = useState<Card[]>(queue.cards)
  const [answered, setAnswered] = useState(0)
  const [turned, setTurned] = useState(false)
  const { save, unsaved, problem, retry } = useSaving((cardId, saved) =>
    // A card on its way back needs to know what its buttons will do next time.
    setCards((cards) =>
      saved
        ? cards.map((card) => (card.id === cardId ? { ...card, ...saved } : card))
        : cards.filter((card) => card.id !== cardId),
    ),
  )
  const button = useRef<HTMLButtonElement>(null)
  const card = cards[0]

  // Space and Enter then do the obvious next thing, and it shows.
  useEffect(() => button.current?.focus({ preventScroll: true }), [answered, turned])

  function answer(grade: Grade) {
    if (!card || !turned) return
    save({ cardId: card.id, grade, seenReps: card.reps })
    const returns = !card.intervals || card.intervals[grade] <= SOON
    setCards(([, ...rest]) =>
      returns ? [...rest, { ...card, reps: card.reps + 1, intervals: undefined }] : rest,
    )
    setAnswered((n) => n + 1)
    setTurned(false)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const grade = GRADES[Number(event.key) - 1]
      if (!grade || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      answer(grade)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function star() {
    if (!card) return
    const set = (isStarred: boolean) =>
      setCards((cards) => cards.map((c) => (c.id === card.id ? { ...c, isStarred } : c)))
    set(!card.isStarred)
    starCard({ data: { cardId: card.id, isStarred: !card.isStarred } }).catch((error) => {
      set(card.isStarred)
      notifyError(error)
    })
  }

  return (
    <StudyFrame
      title="Study"
      setId={setId}
      progress={card && answered / (answered + cards.length)}
      label={card && `${cards.length} left`}
    >
      {card ? (
        <>
          <Flashcard
            key={`${card.id} ${card.reps}`}
            front={card.term}
            back={card.definition}
            turned={turned}
            onTurn={() => setTurned(!turned)}
            note={setId ? undefined : card.setTitle}
            tools={
              <>
                <SpeakButton text={turned ? card.definition : card.term} />
                <StarButton isStarred={card.isStarred} onClick={star} />
              </>
            }
          />
          <p aria-live="polite" className="sr-only">
            {turned ? card.definition || 'No definition yet' : card.term}
          </p>
          <div className="grid h-16 shrink-0 grid-cols-4 gap-2 sm:gap-3">
            {turned ? (
              GRADES.map((grade) => (
                <Button
                  key={grade}
                  ref={grade === 'good' ? button : undefined}
                  look="quiet"
                  onClick={() => answer(grade)}
                  className="h-auto flex-col gap-0 rounded-panel px-1 pointer-coarse:h-auto"
                >
                  {LABELS[grade]}
                  <span className="text-small font-normal text-ink-2 tabular-nums">
                    {card.intervals ? formatInterval(card.intervals[grade]) : '\u00a0'}
                  </span>
                </Button>
              ))
            ) : (
              <Button
                ref={button}
                size="large"
                onClick={() => setTurned(true)}
                className="col-span-4 h-auto"
              >
                Show answer
              </Button>
            )}
          </div>
        </>
      ) : (
        <SessionEnd setId={setId} studied={answered > 0} isSaved={unsaved === 0} onMore={onMore} />
      )}
      {problem && (
        <div role="alert" className="flex shrink-0 items-center justify-between gap-4 text-red">
          {problem}
          <Button look="quiet" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
    </StudyFrame>
  )
}

/**
 * Saves answers one after the other while the person goes on studying. If one
 * fails, it and the ones after it wait, and nothing is lost.
 */
function useSaving(
  onSaved: (cardId: string, saved: { reps: number; intervals: Intervals } | null) => void,
) {
  const waiting = useRef<Answer[]>([])
  const isSaving = useRef(false)
  const [unsaved, setUnsaved] = useState(0)
  const [problem, setProblem] = useState('')

  async function flush() {
    if (isSaving.current) return
    isSaving.current = true
    try {
      for (let next; (next = waiting.current[0]);) {
        const saved = await rateCard({ data: next })
        waiting.current.shift()
        setUnsaved(waiting.current.length)
        setProblem('')
        onSaved(next.cardId, saved)
      }
    } catch (error) {
      setProblem(
        isRedirect(error)
          ? 'You’re signed out. Sign in again in another tab, then come back.'
          : 'Your last answers aren’t saved yet.',
      )
    }
    isSaving.current = false
  }

  useBlocker({
    shouldBlockFn: () =>
      problem !== '' && !window.confirm('Your last answers aren’t saved yet. Leave anyway?'),
    enableBeforeUnload: () => waiting.current.length > 0,
  })

  return {
    unsaved,
    problem,
    retry: flush,
    save(answer: Answer) {
      waiting.current.push(answer)
      setUnsaved(waiting.current.length)
      void flush()
    },
  }
}

function SessionEnd({
  setId,
  studied,
  isSaved,
  onMore,
}: {
  setId?: string
  studied: boolean
  isSaved: boolean
  onMore: () => void
}) {
  const [left, setLeft] = useState<Awaited<ReturnType<typeof getWhatsLeft>>>()

  useEffect(() => {
    if (isSaved) getWhatsLeft({ data: { setId } }).then(setLeft, notifyError)
  }, [isSaved, setId])

  return (
    <StudyEnd
      title={studied ? 'That’s all for now' : 'Nothing to study right now'}
      text={left?.nextDue ? `The next card is due ${formatDue(left.nextDue)}.` : '\u00a0'}
    >
      {left && left.count > 0 && (
        <Button onClick={onMore}>
          Study {left.count} {left.kind === 'due' ? 'more' : 'new'}
        </Button>
      )}
      {setId ? (
        <Link to="/set/$id" params={{ id: setId }} className={buttonClass({ look: 'quiet' })}>
          Back to the set
        </Link>
      ) : (
        <Link to="/" className={buttonClass({ look: 'quiet' })}>
          Go to your library
        </Link>
      )}
    </StudyEnd>
  )
}
