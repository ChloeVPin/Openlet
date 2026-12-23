import { useMemo } from 'react'

/** Bayer's 4×4 thresholds for ordered dither. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const EDGE = 12

/** A gradient in dither dots. The id picks its angle and balance, so it is always the same one. */
function dots(id: string) {
  let hash = 2166136261
  for (const c of id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0
  const angle = ((hash % 16) / 16) * Math.PI * 2
  const balance = 0.4 + (((hash >>> 8) % 8) / 8) * 0.25
  let path = ''
  for (let y = 0; y < EDGE; y++)
    for (let x = 0; x < EDGE; x++) {
      const across = ((x + 0.5) / EDGE - 0.5) * Math.cos(angle)
      const down = ((y + 0.5) / EDGE - 0.5) * Math.sin(angle)
      if ((across + down) * 1.3 + balance > (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16)
        path += `M${x} ${y}h1v1h-1z`
    }
  return path
}

export function Avatar({ id }: { id: string }) {
  const path = useMemo(() => dots(id), [id])
  return (
    <svg
      viewBox={`0 0 ${EDGE} ${EDGE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="size-8 rounded-full bg-blue/20 fill-blue"
    >
      <path d={path} />
    </svg>
  )
}
