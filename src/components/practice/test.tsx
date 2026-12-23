import { useState, type FormEvent } from 'react'
import { answersMatch } from '../../lib/answers'
import { cn } from '../../lib/cn'
import { buildTest, type Question } from '../../lib/questions'
import { StudyFrame } from '../study-frame'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import type { PracticeProps } from './shared'

/** How many questions fit on one sheet. */
const LENGTH = 20

const isRight = (question: Question, answer = '') =>
  question.type === 'written' ? answersMatch(answer, question.answer) : answer === question.answer

/** One sheet of questions, marked all at once. */
export function Test({ setId, cards, onAgain }: PracticeProps) {
  const [questions] = useState(() => buildTest(cards).slice(0, LENGTH))
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [isMarked, setIsMarked] = useState(false)
  const right = questions.filter((q) => isRight(q, answers[q.cardId])).length
  const answered = questions.filter((q) => answers[q.cardId]?.trim()).length

  function submit(event: FormEvent) {
    event.preventDefault()
    setIsMarked(true)
    window.scrollTo(0, 0)
  }

  return (
    <StudyFrame
      title="Test"
      setId={setId}
      grows
      progress={isMarked ? undefined : answered / questions.length}
      label={isMarked ? undefined : `${answered} of ${questions.length}`}
    >
      <form onSubmit={submit} className="mx-auto grid w-full max-w-2xl gap-3 pb-16">
        {isMarked && (
          <div role="status" className="flex items-center justify-between gap-4 pb-4">
            <p className="text-title font-semibold tracking-[-0.01em]">
              {right} of {questions.length} right
            </p>
            <Button autoFocus onClick={onAgain}>
              New test
            </Button>
          </div>
        )}
        {questions.map((question, i) => (
          <QuestionCard
            key={question.cardId}
            question={question}
            number={i + 1}
            answer={answers[question.cardId] ?? ''}
            isMarked={isMarked}
            onAnswer={(answer) => setAnswers({ ...answers, [question.cardId]: answer })}
          />
        ))}
        {!isMarked && (
          <Button type="submit" size="large" className="mt-4">
            Check answers
          </Button>
        )}
      </form>
    </StudyFrame>
  )
}

function QuestionCard({
  question,
  number,
  answer,
  isMarked,
  onAnswer,
}: {
  question: Question
  number: number
  answer: string
  isMarked: boolean
  onAnswer: (answer: string) => void
}) {
  const correct = isRight(question, answer)
  const options =
    question.type === 'choice'
      ? question.options
      : question.type === 'true-false'
        ? ['True', 'False']
        : []

  return (
    <fieldset disabled={isMarked} className="min-w-0 rounded-panel bg-paper p-5 sm:p-6">
      <legend className="sr-only">Question {number}</legend>
      <p dir="auto" className="text-large font-semibold wrap-anywhere whitespace-pre-line">
        {question.prompt}
      </p>
      {question.type === 'true-false' && (
        <p dir="auto" className="mt-1 wrap-anywhere whitespace-pre-line">
          {question.shown}
        </p>
      )}
      {question.type === 'written' ? (
        <Input
          aria-label={`Definition of ${question.prompt}`}
          aria-invalid={(isMarked && !correct) || undefined}
          placeholder="Type the definition"
          value={answer}
          onChange={(event) => onAnswer(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="mt-4"
        />
      ) : (
        <div
          className={cn(
            'mt-4 grid gap-1.5',
            question.type === 'true-false' ? 'grid-cols-2' : 'sm:grid-cols-2',
          )}
        >
          {options.map((option) => (
            <label
              key={option}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-control bg-page px-3.5 py-2.5 has-checked:ring-2 has-checked:ring-blue has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-blue',
                isMarked ? 'cursor-default' : 'cursor-pointer hover:bg-shade',
                isMarked && !correct && 'has-checked:ring-red',
              )}
            >
              <input
                type="radio"
                name={question.cardId}
                checked={answer === option}
                onChange={() => onAnswer(option)}
                className="size-4 shrink-0 accent-blue outline-none"
              />
              <span dir="auto" className="min-w-0 wrap-anywhere">
                {option}
              </span>
            </label>
          ))}
        </div>
      )}
      {isMarked && (
        <p className={cn('mt-4 wrap-anywhere', correct ? 'text-ink-2' : 'text-red')}>
          {correct
            ? 'Right'
            : `${answer.trim() ? 'Wrong' : 'No answer'}. It is: ${cardAnswer(question)}`}
        </p>
      )}
    </fieldset>
  )
}

/** For "False" the useful correction is the real definition. */
const cardAnswer = (question: Question) =>
  question.type === 'true-false' ? question.definition : question.answer
