import { Link } from '@tanstack/react-router'
import { StudyEnd } from '../study-frame'
import { Button, buttonClass } from '../ui/button'

export type PracticeCard = { id: string; term: string; definition: string; stability: number }

export type PracticeProps = {
  setId: string
  cards: PracticeCard[]
  /** Starts a new round. */
  onAgain: () => void
}

export function PracticeEnd({
  setId,
  title,
  text,
  onAgain,
  missed = 0,
  onMissed,
}: {
  setId: string
  title: string
  text?: string
  onAgain: () => void
  missed?: number
  onMissed?: () => void
}) {
  return (
    <StudyEnd title={title} text={text}>
      {missed > 0 && (
        <Button autoFocus onClick={onMissed}>
          Practice the {missed === 1 ? 'one' : missed} you missed
        </Button>
      )}
      <Button look={missed > 0 ? 'quiet' : 'primary'} autoFocus={missed === 0} onClick={onAgain}>
        Again
      </Button>
      <Link to="/set/$id" params={{ id: setId }} className={buttonClass({ look: 'quiet' })}>
        Back to the set
      </Link>
    </StudyEnd>
  )
}
