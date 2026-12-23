/*
 * pnpm db:migrate
 *
 * Builds the database, or brings it up to date. A database from an older Openlet has
 * a different shape: its tables are moved aside, untouched, and copied from.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import type { Sql } from 'postgres'
import { connect } from '../src/lib/db/connect.ts'
import { explainDatabaseError, findSettingProblems, readSettings } from '../src/lib/settings.ts'

const migrationsFolder = path.resolve(import.meta.dirname, '../drizzle')

const OLD_TABLES = [
  'card_metadata',
  'cards',
  'class_sets',
  'class_users',
  'classes',
  'folder_sets',
  'folders',
  'profiles',
  'rate_limits',
  'sessions',
  'sets',
  'study_sessions',
  'users',
]

export async function migrateDatabase(databaseUrl: string, say = console.log) {
  const sql = connect(databaseUrl, 1)
  try {
    if (await isOldDatabase(sql)) await upgradeOldDatabase(sql, say)
    await migrate(drizzle(sql), { migrationsFolder })
    say('The database is ready.')
  } finally {
    await sql.end()
  }
}

async function tablesIn(sql: Sql, schema: string): Promise<string[]> {
  const rows = await sql`select tablename from pg_tables where schemaname = ${schema}`
  return rows.map((row) => row.tablename)
}

async function isOldDatabase(sql: Sql) {
  const tables = await tablesIn(sql, 'public')
  return tables.includes('card_metadata') && !tables.includes('card_progress')
}

/** All of it happens or none of it does. */
async function upgradeOldDatabase(sql: Sql, say: (line: string) => void) {
  const tables = await tablesIn(sql, 'public')
  if (!tables.includes('profiles'))
    throw new Error(
      'This database is from before Openlet used Supabase, and cannot be upgraded. Nothing was changed. Export your sets as CSV with the old version, then start with an empty database.',
    )
  if ((await tablesIn(sql, 'openlet_old')).length > 0)
    throw new Error('A schema named openlet_old already holds tables. Nothing was changed.')

  await sql.begin(async (tx) => {
    // Some columns and tables only came with later versions.
    await tx.unsafe(`
      alter table public.sets add column if not exists cover text;
      alter table public.sets add column if not exists visibility text;
      alter table public.card_metadata add column if not exists is_starred boolean not null default false;
      create table if not exists public.folders (id text primary key, user_id text, name text, description text, created_at timestamptz default now(), updated_at timestamptz default now());
      create table if not exists public.folder_sets (folder_id text, set_id text, added_at timestamptz default now());
    `)

    await tx`create schema if not exists openlet_old`
    for (const table of await tablesIn(tx as unknown as Sql, 'public'))
      if (OLD_TABLES.includes(table))
        await tx`alter table public.${tx(table)} set schema openlet_old`

    const [first] = readMigrationFiles({ migrationsFolder })
    for (const statement of first!.sql) await tx.unsafe(statement)
    await tx.unsafe(`
      create schema if not exists drizzle;
      create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint);
    `)
    await tx`insert into drizzle.__drizzle_migrations (hash, created_at) values (${first!.hash}, ${first!.folderMillis})`

    await tx.unsafe(`
      insert into public.profiles (id, name, created_at)
        select id, coalesce(name, ''), created_at from openlet_old.profiles;

      insert into public.sets (id, user_id, title, description, subject, cover, visibility, created_at, updated_at)
        select id, user_id, title, coalesce(description, ''), coalesce(subject, ''), coalesce(cover, 'default'),
               case when visibility = 'public' then 'public' else 'private' end, created_at, updated_at
        from openlet_old.sets;

      insert into public.cards (id, set_id, term, definition, position)
        select id, set_id, term, definition, position from openlet_old.cards;

      -- The old intervals were not FSRS. Each card stays due on the day it was due,
      -- and starts from that interval with a middling difficulty.
      insert into public.card_progress (user_id, card_id, is_starred, due_at, last_review_at, stability, difficulty, state, scheduled_days, reps, lapses)
        select user_id, card_id, is_starred, last_review + scheduled_days * interval '1 day', last_review,
               greatest(scheduled_days, 1), 5, 2, scheduled_days, reps, lapses
        from openlet_old.card_metadata where reps > 0 and last_review is not null;
      insert into public.card_progress (user_id, card_id, is_starred)
        select user_id, card_id, true from openlet_old.card_metadata where is_starred
        on conflict do nothing;

      insert into public.folders (id, user_id, name, description, created_at, updated_at)
        select id, user_id, name, coalesce(description, ''), created_at, updated_at from openlet_old.folders;
      insert into public.folder_sets (folder_id, set_id, added_at)
        select folder_id, set_id, min(added_at) from openlet_old.folder_sets group by folder_id, set_id;
    `)

    const [moved] = await tx`
      select (select count(*) from public.sets) as sets, (select count(*) from public.cards) as cards,
             (select count(*) from public.card_progress) as progress`
    say(
      `Moved an older database over: ${moved!.sets} sets, ${moved!.cards} cards, progress on ${moved!.progress}.`,
    )
    say('The old tables, classes included, are kept in the schema openlet_old.')
    say('When you no longer need them: drop schema openlet_old cascade;')
  })
}

if (import.meta.main) {
  if (existsSync('.env')) process.loadEnvFile('.env')
  const problem = findSettingProblems().find((line) => line.startsWith('DATABASE_URL'))
  if (problem) {
    console.error(`${problem} Set it in .env.`)
    process.exit(1)
  }
  try {
    await migrateDatabase(readSettings().databaseUrl)
  } catch (error) {
    console.error(explainDatabaseError(error)?.message ?? error)
    process.exit(1)
  }
}
