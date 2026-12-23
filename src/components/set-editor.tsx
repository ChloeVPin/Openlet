import { useBlocker } from '@tanstack/react-router'
import { memo, useCallback, useRef, useState, type FormEvent } from 'react'
import type { CardInput } from '../lib/data/sets'
import { LIMITS } from '../lib/limits'
import type { Pair } from '../lib/parsers'
import { Icon } from './icons'
import { ImportDialog } from './import-dialog'
import { notifyError } from './notice'
import { Button } from './ui/button'
import { Field, Input } from './ui/input'

type Row = Pair & { key: string; id?: string }

export type SetDraft = {
  title: string
  subject: string
  description: string
  cards: CardInput[]
  /** Saved cards that were taken out. */
  removedIds: string[]
}

let added = 0
/** Not `crypto.randomUUID`: browsers keep that from pages on plain http. */
const newRow = (pair: Pair = { term: '', definition: '' }): Row => ({
  ...pair,
  key: `new-${++added}`,
})
const isEmpty = (row: Pair) => !row.term.trim() && !row.definition.trim()

/** There is always an empty card at the end, so Tab leads straight on to the next one. */
function withEmptyEnd(rows: Row[]) {
  const last = rows.at(-1)
  return last && isEmpty(last) && !last.id ? rows : [...rows, newRow()]
}

/** Makes a set, or changes one. Saved cards keep their ids, and so what was learned. */
export function SetEditor({
  heading,
  initial,
  startWithImport = false,
  onSave,
}: {
  heading: string
  initial?: Omit<SetDraft, 'cards' | 'removedIds'> & { cards: (Pair & { id: string })[] }
  startWithImport?: boolean
  onSave: (draft: SetDraft) => Promise<void>
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [subject, setSubject] = useState(initial?.subject ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [rows, setRows] = useState<Row[]>(() => [
    ...(initial?.cards ?? []).map(({ id, term, definition }) => ({
      key: id,
      id,
      term,
      definition,
    })),
    { key: 'first', term: '', definition: '' },
  ])
  const [importing, setImporting] = useState(startWithImport)
  const [problem, setProblem] = useState<{ text: string; key?: string }>()
  const [busy, setBusy] = useState(false)
  const isDirty = useRef(false)

  useBlocker({
    shouldBlockFn: () =>
      isDirty.current && !window.confirm('Your changes aren’t saved yet. Leave anyway?'),
    enableBeforeUnload: () => isDirty.current,
  })

  const touch = (set: (text: string) => void) => (event: { target: { value: string } }) => {
    isDirty.current = true
    set(event.target.value)
  }

  const change = useCallback((key: string, patch: Partial<Pair>) => {
    isDirty.current = true
    setProblem(undefined)
    setRows((rows) =>
      withEmptyEnd(rows.map((row) => (row.key === key ? { ...row, ...patch } : row))),
    )
  }, [])

  const remove = useCallback((key: string) => {
    isDirty.current = true
    setProblem(undefined)
    // The keyboard goes on from the card that takes its place.
    const item = document.getElementById(`card-${key}`)
    const next = item?.nextElementSibling ?? item?.previousElementSibling
    next?.querySelector('textarea')?.focus()
    setRows((rows) => withEmptyEnd(rows.filter((row) => row.key !== key)))
  }, [])

  function fail(text: string, key?: string, field?: string) {
    setProblem({ text, key })
    if (key)
      document.getElementById(`card-${key}`)?.querySelector<HTMLElement>(`[name=${field}]`)?.focus()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const cards = rows.filter((row) => !isEmpty(row))
    for (const { key, term, definition } of cards) {
      const n = rows.findIndex((row) => row.key === key) + 1
      if (!term.trim()) return fail(`Card ${n} has a definition but no term.`, key, 'term')
      for (const [field, text] of Object.entries({ term, definition }))
        if (text.trim().length > LIMITS.side)
          return fail(`Card ${n} is too long: a side holds 2,000 characters.`, key, field)
    }
    if (cards.length > LIMITS.cards)
      return fail(
        `A set holds up to 2,000 cards. This one has ${cards.length.toLocaleString('en')}.`,
      )

    const kept = new Set(cards.map((card) => card.id))
    setBusy(true)
    const wasDirty = isDirty.current
    isDirty.current = false
    try {
      await onSave({
        title,
        subject,
        description,
        cards: cards.map(({ id, term, definition }) => ({ id, term, definition })),
        removedIds: (initial?.cards ?? []).map(({ id }) => id).filter((id) => !kept.has(id)),
      })
    } catch (error) {
      isDirty.current = wasDirty
      notifyError(error)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="sticky top-0 z-10 -mx-2 mb-4 flex h-16 items-center gap-2 bg-page px-2">
        <h1 className="flex-1 truncate text-title font-semibold tracking-[-0.01em]">{heading}</h1>
        <Button look="plain" onClick={() => setImporting(true)}>
          <Icon name="upload" />
          Import
        </Button>
        <Button type="submit" disabled={busy}>
          Save
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Title">
            {(id) => (
              <Input
                id={id}
                required
                pattern=".*\S.*"
                maxLength={LIMITS.title}
                autoComplete="off"
                autoFocus={!initial && !startWithImport}
                value={title}
                onChange={touch(setTitle)}
              />
            )}
          </Field>
        </div>
        <Field label="Subject" optional>
          {(id) => (
            <Input
              id={id}
              maxLength={LIMITS.subject}
              autoComplete="off"
              value={subject}
              onChange={touch(setSubject)}
            />
          )}
        </Field>
        <Field label="Description" optional>
          {(id) => (
            <Input
              id={id}
              maxLength={LIMITS.description}
              autoComplete="off"
              value={description}
              onChange={touch(setDescription)}
            />
          )}
        </Field>
      </div>

      <div className="mt-10 mb-3 flex min-h-10 items-center justify-between gap-4">
        <h2 className="text-large font-semibold">Cards</h2>
        {problem && (
          <p role="alert" className="text-right text-red">
            {problem.text}
          </p>
        )}
      </div>
      <ol className="rounded-panel bg-paper p-1.5">
        {rows.map((row, i) => (
          <EditorRow
            key={row.key}
            row={row}
            number={i + 1}
            isLast={i === rows.length - 1}
            isWrong={problem?.key === row.key}
            onChange={change}
            onRemove={remove}
          />
        ))}
      </ol>

      <ImportDialog
        open={importing}
        onClose={() => setImporting(false)}
        onImport={(pairs, name) => {
          isDirty.current = true
          setImporting(false)
          if (!title && name) setTitle(name.slice(0, LIMITS.title))
          setRows((rows) =>
            withEmptyEnd([...rows.filter((row) => row.id || !isEmpty(row)), ...pairs.map(newRow)]),
          )
        }}
      />
    </form>
  )
}

const side =
  'field-sizing-content min-h-10 w-full resize-none rounded-control px-3 py-2.25 outline-none focus:ring-2 focus:ring-blue focus:ring-inset aria-invalid:ring-2 aria-invalid:ring-red aria-invalid:ring-inset pointer-coarse:text-[16px]'

const EditorRow = memo(function EditorRow({
  row,
  number,
  isLast,
  isWrong,
  onChange,
  onRemove,
}: {
  row: Row
  number: number
  isLast: boolean
  isWrong: boolean
  onChange: (key: string, patch: Partial<Pair>) => void
  onRemove: (key: string) => void
}) {
  return (
    <li
      id={`card-${row.key}`}
      className="flex scroll-mt-20 items-start gap-1 border-b border-line py-1.5 [contain-intrinsic-height:auto_52px] [content-visibility:auto] last:border-0"
    >
      <div className="grid min-w-0 flex-1 gap-x-2 sm:grid-cols-[2fr_3fr]">
        <textarea
          name="term"
          rows={1}
          dir="auto"
          aria-label={`Term ${number}`}
          aria-invalid={(isWrong && !row.term.trim()) || undefined}
          placeholder="Term"
          value={row.term}
          onChange={(event) => onChange(row.key, { term: event.target.value })}
          className={`${side} font-semibold placeholder:font-normal`}
        />
        <textarea
          name="definition"
          rows={1}
          dir="auto"
          aria-label={`Definition ${number}`}
          placeholder="Definition"
          value={row.definition}
          onChange={(event) => onChange(row.key, { definition: event.target.value })}
          className={side}
        />
      </div>
      <Button
        look="plain"
        size="icon"
        aria-label={`Remove card ${number}`}
        onClick={() => onRemove(row.key)}
        className={isLast ? 'invisible' : ''}
      >
        <Icon name="close" className="size-4.5" />
      </Button>
    </li>
  )
})
