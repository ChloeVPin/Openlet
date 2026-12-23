import { useState, type ReactNode } from 'react'
import { setVisibility } from '../lib/actions'
import { COLORS, COVER_ICONS, customColor, splitCover, type CoverIcon } from '../lib/covers'
import { Icon } from './icons'
import { notify } from './notice'
import { CoverTile } from './set-row'
import { Button } from './ui/button'
import { Dialog } from './ui/dialog'
import { Input } from './ui/input'

const choice =
  'relative grid aspect-square cursor-pointer place-items-center rounded-control has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue has-checked:ring-2 has-checked:ring-ink has-checked:ring-offset-2 has-checked:ring-offset-page'

export function CoverDialog({
  cover,
  onClose,
}: {
  cover: string
  onClose: (cover: string) => void
}) {
  const [{ color, icon }, setCover] = useState(splitCover(cover))
  const custom = customColor(color)
  const current = color === 'default' && icon === 'layers' ? 'default' : `${color}|${icon}`

  return (
    <Dialog open onClose={() => onClose(current)} title="Cover">
      <div className="grid gap-5">
        <CoverTile cover={current} className="size-20 justify-self-center" />
        <fieldset>
          <legend className="mb-2 text-small font-semibold">Color</legend>
          <div className="grid grid-cols-5 gap-3">
            {Object.entries(COLORS).map(([name, { label, background }]) => (
              <label key={name} className={choice} style={{ background }}>
                <input
                  type="radio"
                  name="color"
                  aria-label={label}
                  checked={color === name}
                  onChange={() => setCover({ color: name, icon })}
                  className="absolute opacity-0"
                />
              </label>
            ))}
            <label
              className={`${choice} ${custom ? 'ring-2 ring-ink ring-offset-2 ring-offset-page' : ''} bg-paper`}
              style={{ background: custom }}
            >
              {!custom && <Icon name="plus" />}
              <input
                type="color"
                aria-label="Your own color"
                value={custom ?? '#4255ff'}
                onChange={(event) => setCover({ color: `solid:${event.target.value}`, icon })}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-small font-semibold">Icon</legend>
          <div className="grid grid-cols-5 gap-3">
            {Object.entries(COVER_ICONS).map(([name, label]) => (
              <label key={name} className={`${choice} bg-paper`}>
                <input
                  type="radio"
                  name="icon"
                  aria-label={label}
                  checked={icon === name}
                  onChange={() => setCover({ color, icon: name as CoverIcon })}
                  className="absolute opacity-0"
                />
                <Icon name={name as CoverIcon} className="size-6" />
              </label>
            ))}
          </div>
        </fieldset>
        <Button onClick={() => onClose(current)} className="justify-self-end">
          Done
        </Button>
      </div>
    </Dialog>
  )
}

export function ShareDialog({
  open,
  set,
  busy,
  run,
  onClose,
}: {
  open: boolean
  set: { id: string; visibility: 'private' | 'public' }
  busy: boolean
  run: (action: () => Promise<unknown>) => void
  onClose: () => void
}) {
  const isPublic = set.visibility === 'public'
  const link = typeof location === 'undefined' ? '' : `${location.origin}/public/${set.id}`
  const change = (visibility: 'private' | 'public') => (
    <Button
      look={isPublic ? 'quiet' : 'primary'}
      disabled={busy}
      onClick={() => run(() => setVisibility({ data: { setId: set.id, visibility } }))}
    >
      Make {visibility}
    </Button>
  )
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isPublic ? 'This set is public' : 'Only you see this set'}
    >
      <div className="grid gap-5">
        <p className="text-ink-2">
          {isPublic
            ? 'Anyone with the link can read it, and everyone signed in here finds it under Public. What each person learns stays their own.'
            : 'Make it public to share it. Anyone with the link can then read it, and everyone signed in here finds it under Public.'}
        </p>
        {isPublic && (
          <Input
            readOnly
            aria-label="Link"
            value={link}
            onFocus={(event) => event.target.select()}
          />
        )}
        <div className="flex justify-end gap-2">
          {change(isPublic ? 'private' : 'public')}
          {isPublic && (
            <Button
              onClick={() =>
                // Browsers only allow this on https and localhost.
                navigator.clipboard
                  ? navigator.clipboard.writeText(link).then(() => notify('Link copied.'))
                  : notify('Select the link and copy it.')
              }
            >
              Copy link
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  )
}

/** A list of things to turn on or off, each saved at once. */
export function CheckDialog({
  open,
  title,
  empty,
  items,
  onToggle,
  onClose,
  children,
}: {
  open: boolean
  title: string
  empty: string
  items: { id: string; label: string; isOn: boolean }[]
  onToggle: (id: string, isOn: boolean) => void
  onClose: () => void
  children?: ReactNode
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {items.length === 0 ? (
        <p className="text-ink-2">{empty}</p>
      ) : (
        <ul className="max-h-[50dvh] overflow-y-auto rounded-panel bg-paper p-1.5">
          {items.map(({ id, label, isOn }) => (
            <li key={id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 hover:bg-page">
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={() => onToggle(id, !isOn)}
                  className="size-4.5 shrink-0 accent-blue"
                />
                <span className="truncate">{label}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {children && <div className="mt-5 flex justify-end">{children}</div>}
    </Dialog>
  )
}
