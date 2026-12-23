import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { readSettings } from '../settings'
import { connect } from './connect'
import * as schema from './schema'

export type Database = PostgresJsDatabase<typeof schema>

let database: Database | undefined

/** Opens the connection on first use, so a build never needs a database. */
export function db(): Database {
  return (database ??= drizzle(connect(readSettings().databaseUrl), { schema }))
}
