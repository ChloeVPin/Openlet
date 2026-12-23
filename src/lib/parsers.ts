export type Pair = { term: string; definition: string }

const LIST_ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/
const DASH = /\s+[-–—]\s+/

/**
 * Reads cards from text: CSV, tab-separated, "term - definition" lines, a Markdown
 * table, or a Markdown list with the definition nested under its term.
 */
export function parseCards(text: string, fileName = ''): Pair[] {
  const clean = fromAnki(text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'))
  const lines = clean.split('\n').filter((line) => line.trim())
  const most = (test: (line: string) => boolean) => lines.filter(test).length > lines.length / 2

  let pairs: Pair[]
  if (/\.csv$/i.test(fileName)) pairs = parseDelimited(clean, commaOrSemicolon(lines))
  else if (lines.some((line) => TABLE_RULE.test(line))) pairs = parseTable(lines)
  else if (most((line) => line.includes('\t'))) pairs = parseDelimited(clean, '\t')
  else if (lines.some((line) => LIST_ITEM.test(line))) pairs = parseList(lines)
  else if (most((line) => DASH.test(line))) pairs = lines.map(splitLine)
  else pairs = parseDelimited(clean, commaOrSemicolon(lines))

  return pairs
    .map(({ term, definition }) => ({ term: term.trim(), definition: definition.trim() }))
    .filter(({ term }) => term)
}

const ENTITIES: Record<string, string> = { nbsp: ' ', lt: '<', gt: '>', amp: '&' }

/** Anki puts notes about the file on top, like "#html:true", and writes HTML in the cards. */
function fromAnki(text: string): string {
  const head = /^(#[a-z ]+:.*\n)+/.exec(text)?.[0]
  if (!head) return text
  const body = text.slice(head.length)
  if (!head.includes('#html:true')) return body
  return body
    .replace(/<br\s*\/?>|<\/div>(?=.)/gi, ' ')
    .replace(/<[^>\n]*>|<|&(nbsp|lt|gt|amp);/g, (_, name: string) => ENTITIES[name] ?? '')
}

/** European spreadsheets write semicolons. */
const commaOrSemicolon = ([first = '']: string[]) =>
  !first.includes(',') && first.includes(';') ? ';' : ','

/** Understands quoted fields, which may hold the delimiter, doubled quotes and line breaks. */
function parseDelimited(text: string, delimiter: string): Pair[] {
  const quoted = new RegExp(`\\s*"((?:[^"]|"")*)"[^\\S\\n${delimiter}]*(?=${delimiter}|\\n|$)`, 'y')
  const plain = new RegExp(`[^${delimiter}\\n]*`, 'y')
  const records: string[][] = [[]]
  let at = 0
  while (at <= text.length) {
    quoted.lastIndex = plain.lastIndex = at
    const match = quoted.exec(text)
    if (match) {
      records.at(-1)!.push(match[1]!.replaceAll('""', '"'))
      at = quoted.lastIndex
    } else {
      records.at(-1)!.push(plain.exec(text)![0])
      at = plain.lastIndex
    }
    if (text[at] === '\n') records.push([])
    at++
  }
  const [first] = records
  const hasHeader =
    /^\s*(term|front|question)\s*$/i.test(first?.[0] ?? '') &&
    /^\s*(definition|back|answer)\s*$/i.test(first?.[1] ?? '')
  return records
    .slice(hasHeader ? 1 : 0)
    .map(([term = '', definition = '']) => ({ term, definition }))
}

function parseTable(lines: string[]): Pair[] {
  const rule = lines.findIndex((line) => TABLE_RULE.test(line))
  return lines
    .slice(rule + 1)
    .filter((line) => line.includes('|'))
    .map((line) => {
      const [term = '', definition = ''] = line
        .trim()
        .replace(/^\||(?<!\\)\|$/g, '')
        .split(/(?<!\\)\|/)
        .map((cell) => plainText(cell.replaceAll('\\|', '|')))
      return { term, definition }
    })
}

/** Items at the outer level are terms. Whatever sits deeper belongs to the term above. */
function parseList(lines: string[]): Pair[] {
  const indent = (space: string) => space.replaceAll('\t', '    ').length
  const items = lines.map((line) => LIST_ITEM.exec(line))
  const outer = Math.min(...items.flatMap((item) => (item ? [indent(item[1]!)] : [])))

  const found: { term: string; under: string[] }[] = []
  lines.forEach((line, i) => {
    const item = items[i]
    if (item && indent(item[1]!) === outer) found.push({ term: item[2]!, under: [] })
    // Anything else counts only when it is indented under a term. Headings are not.
    else if (/^\s/.test(line)) found.at(-1)?.under.push(plainText(item?.[2] ?? line))
  })
  return found.map(({ term, under }) =>
    under.length > 0
      ? { term: plainText(term).replace(/:$/, ''), definition: under.join('\n') }
      : splitLine(term),
  )
}

/** "term - definition" or "term: definition". */
function splitLine(line: string): Pair {
  const text = plainText(line)
  const at = DASH.exec(text) ?? /:\s+/.exec(text)
  if (!at) return { term: text, definition: '' }
  return { term: text.slice(0, at.index), definition: text.slice(at.index + at[0].length) }
}

const plainText = (markdown: string) => markdown.trim().replace(/(\*\*|__)(.+?)\1/g, '$2')

/** Spreadsheets do not always save as UTF-8. */
export function decodeText(bytes: ArrayBuffer): string {
  const [a, b] = new Uint8Array(bytes)
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(bytes)
  if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function toCsv(pairs: Pair[]): string {
  const quote = (text: string) => `"${text.replaceAll('"', '""')}"`
  // The mark at the start makes Excel read it as UTF-8.
  return '\ufeff' + pairs.map((pair) => `${quote(pair.term)},${quote(pair.definition)}\n`).join('')
}
