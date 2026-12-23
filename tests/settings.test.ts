import { describe, expect, it } from 'vitest'
import { connectionOptions } from '../src/lib/db/connect'
import { explainDatabaseError, findSettingProblems, readSettings } from '../src/lib/settings'

const good = {
  DATABASE_URL: 'postgresql://user:password@localhost:5432/openlet',
  SUPABASE_URL: 'https://abc.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc',
}

const keyFor = (role: string) =>
  `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`

describe('settings', () => {
  it('are fine when they are all there', () => {
    expect(findSettingProblems(good)).toEqual([])
    expect(findSettingProblems({ ...good, SUPABASE_PUBLISHABLE_KEY: keyFor('anon') })).toEqual([])
  })

  it('are each named when missing', () => {
    const problems = findSettingProblems({})
    expect(problems).toHaveLength(3)
    for (const name of Object.keys(good))
      expect(problems.some((problem) => problem.startsWith(name))).toBe(true)
  })

  it.each([
    ['DATABASE_URL', 'postgresql://postgres:[YOUR-PASSWORD]@db.abc.supabase.co:5432/postgres'],
    ['DATABASE_URL', 'localhost:5432'],
    ['SUPABASE_URL', 'https://your-project.supabase.co'],
    ['SUPABASE_PUBLISHABLE_KEY', 'sb_secret_abc'],
    ['SUPABASE_PUBLISHABLE_KEY', keyFor('service_role')],
    ['SITE_URL', 'https://cards.example.com/path'],
  ])('%s cannot be %s', (name, value) => {
    const problems = findSettingProblems({ ...good, [name]: value })
    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain(name)
  })

  it('still work under their old names', () => {
    const old = { VITE_SUPABASE_URL: 'https://abc.supabase.co/', VITE_SUPABASE_ANON_KEY: 'key' }
    expect(readSettings(old)).toMatchObject({
      supabaseUrl: 'https://abc.supabase.co',
      supabaseKey: 'key',
    })
  })
})

describe('SSL', () => {
  it.each([
    ['postgresql://a:b@localhost:5432/x', false],
    ['postgresql://a:b@127.0.0.1/x', false],
    ['postgresql://a:b@[::1]:5432/x', false],
    ['postgresql://a:b@postgres:5432/x', false],
    ['postgresql://a:b@db.abc.supabase.co:5432/x', 'require'],
    ['postgresql://a:b@db.example.com/x?sslmode=disable', undefined],
  ])('for %s is %s', (url, ssl) => expect(connectionOptions(url).ssl).toBe(ssl))
})

describe('database errors', () => {
  it('say what to do', () => {
    const missing = Object.assign(new Error('relation "sets" does not exist'), { code: '42P01' })
    const wrapped = new Error('Failed query', { cause: missing })
    expect(explainDatabaseError(wrapped)?.message).toContain('pnpm db:migrate')
  })

  it('are left alone when the host can do nothing about them', () => {
    expect(explainDatabaseError(new Error('oops'))).toBeUndefined()
  })
})
