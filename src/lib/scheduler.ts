import { DefaultScheduler, Rating, type State } from 'ts-fsrs'
import type { cardProgress } from './db/schema'
import { GRADES, type Grade, type Intervals } from './grades'

type Row = typeof cardProgress.$inferSelect
export type Progress = Omit<Row, 'userId' | 'cardId' | 'isStarred'>

/*
 * FSRS-6 with its published defaults and Anki's learning steps (1 and 10 minutes).
 * FSRS-7 also needs every past review of a card, which older databases don't have.
 * No fuzz: a button says exactly what it will do.
 */
const scheduler = DefaultScheduler({ version: 'FSRS-6' })

const RATINGS = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy }

const STATUS = ['new', 'learning', 'review', 'learning'] as const

async function toCard(progress: Progress | null | undefined, now: Date) {
  const { newCard } = await scheduler
  if (!progress?.dueAt) return newCard({ cardId: 'card', now })
  const { dueAt, state, ...rest } = progress
  return { ...rest, dueAt, state: state as State, scheduleStatus: STATUS[state]!, cardId: 'card' }
}

/** What a card's progress becomes after an answer. */
export async function review(
  progress: Progress | null | undefined,
  grade: Grade,
  now: Date,
): Promise<Progress> {
  const { card } = (await scheduler).review({
    card: await toCard(progress, now),
    grade: RATINGS[grade],
    now,
  })
  return {
    dueAt: card.dueAt,
    lastReviewAt: card.lastReviewAt,
    stability: card.stability,
    difficulty: card.difficulty,
    state: card.state,
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
    reps: card.reps,
    lapses: card.lapses,
  }
}

export async function previewIntervals(
  progress: Progress | null | undefined,
  now: Date,
): Promise<Intervals> {
  const intervals = {} as Intervals
  for (const grade of GRADES)
    intervals[grade] = (await review(progress, grade, now)).dueAt!.getTime() - now.getTime()
  return intervals
}
