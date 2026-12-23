const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const some = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`

/** How long until a card returns, short enough for a button. */
export function formatInterval(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))} min`
  if (ms < DAY) return some(Math.round(ms / HOUR), 'hour')
  const days = Math.round(ms / DAY)
  if (days < 31) return some(days, 'day')
  if (days < 365) return some(Math.round(days / 30.4), 'month')
  return some(Math.round((days / 365) * 10) / 10, 'year')
}

/** When the next card is due, in the reader's own time. */
export function formatDue(due: Date, now = new Date()): string {
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((midnight(due).getTime() - midnight(now).getTime()) / DAY)
  if (due.getTime() - now.getTime() < HOUR)
    return `in ${formatInterval(Math.max(0, due.getTime() - now.getTime()))}`
  if (days === 0) return 'later today'
  if (days === 1) return 'tomorrow'
  return `in ${formatInterval(days * DAY)}`
}
