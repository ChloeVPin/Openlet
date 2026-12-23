/** Whether a typed answer is right, small slips allowed. */
export function answersMatch(typed: string, correct: string): boolean {
  const a = normalize(typed)
  const b = normalize(correct)
  // Answers made only of symbols, like "≠".
  if (!a || !b) return typed.trim() !== '' && typed.trim() === correct.trim()
  if (a === b) return true
  // A slip in a number is another number: 1945 is not 1946.
  if (digits(a) !== digits(b)) return false
  const length = Math.max(a.length, b.length)
  const allowed = length <= 3 ? 0 : length <= 8 ? 1 : Math.floor(length * 0.15)
  return distance(a, b) <= allowed
}

const digits = (text: string) => text.replace(/\D/g, '')

function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}\s'.,-]/gu, ' ')
    .replace(/[.,](?!\d)|(?<!\d)[.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Levenshtein: how many letters to add, drop or change. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    row = next
  }
  return row[b.length]!
}
