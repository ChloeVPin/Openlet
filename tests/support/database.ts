import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { inject } from 'vitest'
import { migrateDatabase } from '../../scripts/migrate'
import * as schema from '../../src/lib/db/schema'

/** A new, empty database. */
export async function createDatabase() {
  const name = `test_${crypto.randomUUID().replaceAll('-', '')}`
  const admin = postgres(`${inject('postgresUrl')}/postgres`, { max: 1 })
  await admin.unsafe(`create database ${name}`)
  await admin.end()
  return `${inject('postgresUrl')}/${name}`
}

/** A database with Openlet's tables and two people in it. */
export async function openDatabase() {
  const url = await createDatabase()
  await migrateDatabase(url, () => {})
  const sql = postgres(url, { onnotice: () => {} })
  const db = drizzle(sql, { schema })
  await db.insert(schema.profiles).values([{ id: 'ada' }, { id: 'ben' }])
  return { db, url, close: () => sql.end() }
}
