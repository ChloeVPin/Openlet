/** The four answers, from "didn't know it" to "too easy". Kept apart from the scheduler so the browser need not load it. */
export const GRADES = ['again', 'hard', 'good', 'easy'] as const
export type Grade = (typeof GRADES)[number]

/** Milliseconds until the card comes back, for each answer. */
export type Intervals = Record<Grade, number>
