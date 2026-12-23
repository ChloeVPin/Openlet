import type { IconName } from '../components/icons'

/*
 * A set's cover: a color, then `|` and an icon, as in "mint|flask-conical" or
 * "solid:#ff8800|brain". These are the only colors outside styles.css, because
 * people pick them for their own sets.
 */

export type Cover = { background: string; ink: string }

export const COLORS = {
  default: { label: 'Openlet', background: '#e9ecff', ink: '#2a35b8' },
  blue: { label: 'Blue', background: '#4255ff', ink: '#ffffff' },
  sky: { label: 'Sky', background: '#d6ebff', ink: '#1a4a7a' },
  mint: { label: 'Mint', background: '#cdf1df', ink: '#0d5c3d' },
  amber: { label: 'Amber', background: '#ffe8b8', ink: '#7a4a00' },
  rose: { label: 'Rose', background: '#ffd9e7', ink: '#8a2458' },
  lavender: { label: 'Lavender', background: '#e2daff', ink: '#4c2a8a' },
  slate: { label: 'Gray', background: '#e4e4e4', ink: '#3a3a3a' },
  night: { label: 'Night', background: '#2a2d5c', ink: '#e8eaff' },
} satisfies Record<string, Cover & { label: string }>

export const COVER_ICONS = {
  layers: 'Cards',
  'book-open': 'Open book',
  'book-marked': 'Book',
  'graduation-cap': 'Graduation cap',
  brain: 'Brain',
  lightbulb: 'Light bulb',
  atom: 'Atom',
  beaker: 'Test tube',
  'flask-conical': 'Flask',
  microscope: 'Microscope',
  globe: 'Globe',
  languages: 'Translation',
  calculator: 'Math',
  palette: 'Palette',
  music: 'Music',
} satisfies Partial<Record<IconName, string>>

export type CoverIcon = keyof typeof COVER_ICONS

const names = (record: object) => Object.keys(record).join('|')
export const COVER_PATTERN = new RegExp(
  `^(${names(COLORS)}|solid:#[0-9a-f]{6})(\\|(${names(COVER_ICONS)}))?$`,
)

export const customColor = (color: string) => /^solid:(#[0-9a-f]{6})$/i.exec(color)?.[1]

export function splitCover(cover: string): { color: string; icon: CoverIcon } {
  const [color = '', icon = ''] = cover.split('|')
  return {
    color: color in COLORS || customColor(color) ? color : 'default',
    icon: icon in COVER_ICONS ? (icon as CoverIcon) : 'layers',
  }
}

export function coverStyle(cover: string): Cover {
  const { color } = splitCover(cover)
  const custom = customColor(color)
  if (custom) return { background: custom, ink: inkOn(custom) }
  return COLORS[color as keyof typeof COLORS]
}

/** Black or white, whichever is easier to see on the color. */
function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#1a1a1a' : '#ffffff'
}
