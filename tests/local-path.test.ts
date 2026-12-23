import { expect, it } from 'vitest'
import { localPath } from '../src/lib/local-path'

it.each([
  ['/set/1?x=2', '/set/1?x=2'],
  ['//evil.example', '/'],
  ['/\\evil.example', '/'],
  ['https://evil.example', '/'],
  ['javascript:alert(1)', '/'],
  [undefined, '/'],
])('leads from %s to %s', (path, result) => expect(localPath(path)).toBe(result))
