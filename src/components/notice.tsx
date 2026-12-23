import { useSyncExternalStore } from 'react'

let notice = ''
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function show(text: string) {
  notice = text
  for (const listener of listeners) listener()
}

/** One line at the bottom of the screen that goes away by itself. */
export function notify(text: string) {
  clearTimeout(timer)
  show(text)
  timer = setTimeout(show, 5000, '')
}

/** For a server function that failed: its message is already in plain words. */
export function notifyError(error: unknown) {
  notify(
    error instanceof Error && error.message ? error.message : 'Something went wrong. Try again.',
  )
}

export function Notice() {
  const text = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => notice,
    () => '',
  )
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-6 z-60 flex justify-center"
    >
      {text && (
        <p className="max-w-md rounded-panel bg-ink px-5 py-3 text-paper shadow-pop">{text}</p>
      )}
    </div>
  )
}
