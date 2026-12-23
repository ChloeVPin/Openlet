import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { buildBoard, type Tile } from '../../lib/questions'
import { StudyFrame } from '../study-frame'
import { PracticeEnd, type PracticeProps } from './shared'

const nameOf = (tile: Tile) => `${tile.side} ${tile.id}`

/** Find the pairs, against the clock. */
export function Match({ setId, cards, onAgain }: PracticeProps) {
  const [tiles] = useState(() => buildBoard(cards))
  const [chosen, setChosen] = useState<Tile>()
  const [wrong, setWrong] = useState<string[]>([])
  const [found, setFound] = useState<string[]>([])
  const [misses, setMisses] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const pairs = tiles.length / 2
  const isDone = found.length === pairs

  useEffect(() => {
    if (isDone) return
    const started = Date.now() - seconds * 1000
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250)
    return () => clearInterval(timer)
    // The clock starts with the board and stops with the last pair.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  useEffect(() => {
    if (wrong.length === 0) return
    const timer = setTimeout(setWrong, 600, [])
    return () => clearTimeout(timer)
  }, [wrong])

  function press(tile: Tile) {
    if (found.includes(tile.id)) return
    if (!chosen || nameOf(chosen) === nameOf(tile)) return setChosen(chosen ? undefined : tile)
    setChosen(undefined)
    if (chosen.id === tile.id) return setFound([...found, tile.id])
    setWrong([nameOf(chosen), nameOf(tile)])
    setMisses(misses + 1)
  }

  return (
    <StudyFrame
      title="Match"
      setId={setId}
      progress={found.length / pairs}
      label={isDone ? undefined : `${seconds} s`}
    >
      {isDone ? (
        <PracticeEnd
          setId={setId}
          title={`All matched in ${seconds} seconds`}
          text={
            misses === 0
              ? 'Without a mistake.'
              : `With ${misses} mistake${misses === 1 ? '' : 's'}.`
          }
          onAgain={onAgain}
        />
      ) : (
        <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {tiles.map((tile) => {
            const isFound = found.includes(tile.id)
            const isWrong = wrong.includes(nameOf(tile))
            const isChosen = chosen && nameOf(chosen) === nameOf(tile)
            return (
              <button
                key={nameOf(tile)}
                type="button"
                // Still there for the keyboard, which would lose its place.
                aria-disabled={isFound}
                aria-pressed={isChosen}
                onClick={() => press(tile)}
                className={cn(
                  'grid min-h-16 min-w-0 place-items-center overflow-hidden rounded-panel bg-paper p-3 text-center ring-inset',
                  tile.side === 'term' && 'font-semibold',
                  isFound ? 'cursor-default bg-transparent text-ink-3/50' : 'hover:bg-shade',
                  isChosen && 'ring-2 ring-blue',
                  isWrong && 'text-red ring-2 ring-red',
                )}
              >
                <span
                  dir="auto"
                  className={cn(
                    'line-clamp-5 max-w-full wrap-anywhere',
                    tile.text.length <= 40 && 'sm:text-large',
                  )}
                >
                  {tile.text}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </StudyFrame>
  )
}
