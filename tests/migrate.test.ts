import { readFile } from 'node:fs/promises'
import postgres from 'postgres'
import { describe, expect, it, onTestFinished } from 'vitest'
import { migrateDatabase } from '../scripts/migrate'
import { createDatabase } from './support/database'

async function openEmpty() {
  const url = await createDatabase()
  const sql = postgres(url, { max: 1, onnotice: () => {} })
  onTestFinished(() => sql.end())
  return { url, sql }
}

const quiet = () => {}

it('builds an empty database, and changes nothing the second time', async () => {
  const { url, sql } = await openEmpty()
  await migrateDatabase(url, quiet)
  await sql`insert into profiles (id) values ('ada')`
  await migrateDatabase(url, quiet)
  expect(await sql`select id from profiles`).toHaveLength(1)

  const open = await sql`
    select relname from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`
  expect(open).toHaveLength(0)
})

describe('a database from an older Openlet', () => {
  async function openOld() {
    const old = await openEmpty()
    const file = await readFile(new URL('fixtures/old-database.sql', import.meta.url), 'utf8')
    for (const statement of file.split('--> statement-breakpoint'))
      if (statement.trim()) await old.sql.unsafe(statement)
    await old.sql.unsafe(`
      insert into profiles (id, name) values ('ada', 'Ada');
      insert into sets (id, user_id, title, visibility) values ('s', 'ada', 'Capitals', 'public');
      insert into cards (id, set_id, term, definition, position) values
        ('c1', 's', 'Mali', 'Bamako', 0), ('c2', 's', 'Ghana', 'Accra', 1), ('c3', 's', 'Kenya', 'Nairobi', 2);
      insert into card_metadata (card_id, user_id, set_id, stability, scheduled_days, reps, last_review, is_starred) values
        ('c1', 'ada', 's', 6, 6, 3, '2026-01-01T09:00:00Z', true),
        ('c2', 'ada', 's', 0, 0, 0, null, true);
      insert into folders (id, user_id, name) values ('f', 'ada', 'Exam');
      insert into folder_sets (folder_id, set_id) values ('f', 's');
      insert into classes (id, user_id, name) values ('k', 'ada', 'Year 9');
    `)
    return old
  }

  it('keeps sets, cards, stars, folders and due dates', async () => {
    const { url, sql } = await openOld()
    await migrateDatabase(url, quiet)
    await migrateDatabase(url, quiet)

    expect(await sql`select title, visibility from sets`).toMatchObject([
      { title: 'Capitals', visibility: 'public' },
    ])
    expect(await sql`select id from cards order by position`).toMatchObject([
      { id: 'c1' },
      { id: 'c2' },
      { id: 'c3' },
    ])
    expect(await sql`select * from card_progress order by card_id`).toMatchObject([
      {
        card_id: 'c1',
        due_at: new Date('2026-01-07T09:00:00Z'),
        state: 2,
        reps: 3,
        is_starred: true,
      },
      { card_id: 'c2', due_at: null, state: 0, reps: 0, is_starred: true },
    ])
    expect(await sql`select * from folder_sets`).toHaveLength(1)
    expect(await sql`select name from openlet_old.classes`).toMatchObject([{ name: 'Year 9' }])
  })

  it('is left as it was when something goes wrong', async () => {
    const { url, sql } = await openOld()
    // A row that the new tables refuse.
    await sql`alter table sets alter column title drop not null`
    await sql`insert into sets (id, user_id, title) values ('bad', 'ada', null)`
    await expect(migrateDatabase(url, quiet)).rejects.toThrow()
    expect(await sql`select card_id from public.card_metadata`).toHaveLength(2)
    expect(await sql`select 1 from pg_namespace where nspname = 'openlet_old'`).toHaveLength(0)
  })
})
