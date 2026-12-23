import { useDeferredValue, useMemo, useState } from 'react'
import { LIMITS } from '../lib/limits'
import { decodeText, parseCards, type Pair } from '../lib/parsers'
import { notify } from './notice'
import { count } from './set-row'
import { Button, buttonClass } from './ui/button'
import { Dialog } from './ui/dialog'
import { TextArea } from './ui/input'

/** Cards from pasted text or a file, shown before they are added. */
export function ImportDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean
  onClose: () => void
  /** `name` is the file's, for a set without a title. */
  onImport: (pairs: Pair[], name: string) => void
}) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const settled = useDeferredValue(text)
  const pairs = useMemo(() => parseCards(settled, fileName), [settled, fileName])
  const tooMany = pairs.length > LIMITS.cards

  async function read(file: File | undefined) {
    if (!file) return
    if (file.size > 10_000_000) return notify('That file is larger than 10 MB.')
    setText(decodeText(await file.arrayBuffer()))
    setFileName(file.name)
  }

  function add() {
    onImport(pairs, fileName.replace(/\.[^.]*$/, ''))
    setText('')
    setFileName('')
  }

  return (
    <Dialog open={open} onClose={onClose} title="Import cards">
      <div className="grid gap-4">
        <p className="text-ink-2">
          One card on each line, the term first, then a comma, a tab or a dash. Markdown lists and
          tables work too.
        </p>
        <TextArea
          aria-label="Cards to import"
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setFileName('')
          }}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            const [file] = event.dataTransfer.files
            if (!file) return
            event.preventDefault()
            void read(file)
          }}
          placeholder={'la acera, the pavement\ncruzar, to cross'}
          className="max-h-60 min-h-32 overflow-y-auto"
        />
        {text.trim() && (
          <div aria-live="polite" className="text-small">
            <p className={tooMany ? 'text-red' : 'text-ink-2'}>
              {tooMany
                ? `A set holds up to 2,000 cards. This has ${pairs.length.toLocaleString('en')}.`
                : pairs.length === 0
                  ? 'No cards found in this text.'
                  : `${count(pairs.length, 'card')} found. The first:`}
            </p>
            {pairs[0] && (
              <p className="mt-1 line-clamp-3 wrap-anywhere">
                <b className="font-semibold">{pairs[0].term}</b>
                <br />
                {pairs[0].definition || 'No definition'}
              </p>
            )}
          </div>
        )}
        <div className="flex justify-between gap-2">
          <label
            className={buttonClass(
              { look: 'quiet' },
              'cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue',
            )}
          >
            Choose a file
            <input
              type="file"
              accept=".csv,.tsv,.txt,.md,.markdown,text/*"
              onChange={(event) => {
                void read(event.target.files?.[0])
                event.target.value = ''
              }}
              className="absolute size-px opacity-0"
            />
          </label>
          <Button onClick={add} disabled={pairs.length === 0 || tooMany}>
            {pairs.length > 0 && !tooMany ? `Add ${count(pairs.length, 'card')}` : 'Add cards'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
