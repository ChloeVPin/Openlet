import { describe, expect, it } from 'vitest'
import { decodeText, parseCards, toCsv } from '../src/lib/parsers'

const pairs = (text: string, name?: string) =>
  parseCards(text, name).map(({ term, definition }) => [term, definition])

describe('Markdown lists', () => {
  it('take the definition nested under its term', () => {
    const text =
      '# Biology\n\n- Mitochondrion\n  - Makes ATP\n- **Ribosome**\n  - Builds proteins\n'
    expect(pairs(text)).toEqual([
      ['Mitochondrion', 'Makes ATP'],
      ['Ribosome', 'Builds proteins'],
    ])
  })

  it('keep every line under a term, with tabs, numbers and plain text', () => {
    const text =
      '1. Osmosis\n\t- Water moves\n\t- Through a membrane\n2. Enzyme\n   Speeds up a reaction'
    expect(pairs(text)).toEqual([
      ['Osmosis', 'Water moves\nThrough a membrane'],
      ['Enzyme', 'Speeds up a reaction'],
    ])
  })

  it('also read flat lines', () => {
    expect(pairs('- cruzar - to cross\n- la acera: the pavement\n- doblar')).toEqual([
      ['cruzar', 'to cross'],
      ['la acera', 'the pavement'],
      ['doblar', ''],
    ])
  })
})

describe('CSV', () => {
  it('understands quotes, commas, line breaks and a heading', () => {
    const text = 'term,definition\r\n"Hello, world","said ""hi""\nto all"\r\nplain,text\r\n'
    expect(pairs(text, 'cards.csv')).toEqual([
      ['Hello, world', 'said "hi"\nto all'],
      ['plain', 'text'],
    ])
  })

  it('understands semicolons, and leaves dashes alone', () => {
    expect(pairs('a - b;c\nd;e', 'x.CSV')).toEqual([
      ['a - b', 'c'],
      ['d', 'e'],
    ])
  })

  it('comes back the same after a round trip', () => {
    const cards = [
      { term: 'a "b", c', definition: 'line\nbreak; tab\there' },
      { term: '¿Qué?', definition: '' },
    ]
    expect(parseCards(toCsv(cards), 'cards.csv')).toEqual(cards)
  })
})

it('reads tabs, dashes and tables', () => {
  expect(pairs('Mali\tBamako\nGhana\tAccra')).toEqual([
    ['Mali', 'Bamako'],
    ['Ghana', 'Accra'],
  ])
  expect(pairs('Mali - Bamako\nwell-known – famous')).toEqual([
    ['Mali', 'Bamako'],
    ['well-known', 'famous'],
  ])
  expect(pairs('| Term | Means |\n| --- | :-- |\n| a \\| b | **c** |')).toEqual([['a | b', 'c']])
})

it('reads what Anki exports as plain text', () => {
  const text =
    '#separator:tab\n#html:true\n#tags column:3\n<b>Mali</b>\tBamako<br>on the Niger\tafrica\n1 &lt; 2\ttrue\t\n'
  expect(pairs(text, 'Notes.txt')).toEqual([
    ['Mali', 'Bamako on the Niger'],
    ['1 < 2', 'true'],
  ])
})

it('takes nested and unfinished tags out of an Anki export', () => {
  const text = '#separator:tab\n#html:true\n<<b>Mali</b>\tBamako\nOslo <script\tNorway\n&lt;b&gt;\t&amp;lt;&nbsp;1\n'
  expect(pairs(text, 'Notes.txt')).toEqual([
    ['Mali', 'Bamako'],
    ['Oslo script', 'Norway'],
    ['<b>', '&lt; 1'],
  ])
})

it('finds nothing in nothing', () => {
  expect(parseCards('')).toEqual([])
  expect(parseCards(' \n\n ')).toEqual([])
})

it('reads files that are not UTF-8', () => {
  const latin = Uint8Array.from([0x63, 0x61, 0x66, 0xe9])
  expect(decodeText(latin.buffer)).toBe('café')
  const utf16 = new Uint8Array(Buffer.from('\ufeffcafé', 'utf16le'))
  expect(decodeText(utf16.buffer).replace('\ufeff', '')).toBe('café')
})
