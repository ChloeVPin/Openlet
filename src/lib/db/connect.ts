import postgres from 'postgres'

/** A database on this machine or in the same Docker network, where SSL is not usual. */
function isLocal(host: string) {
  return !host.includes('.') || host.startsWith('127.') || host.endsWith('.local')
}

/**
 * SSL is on for a database elsewhere and off for a local one. `?sslmode=` in the
 * address decides otherwise.
 */
export function connectionOptions(databaseUrl: string) {
  const url = new URL(databaseUrl)
  const local = isLocal(url.hostname) || url.hostname === '[::1]'
  return {
    ...(url.searchParams.has('sslmode')
      ? {}
      : { ssl: local ? (false as const) : ('require' as const) }),
    // Supabase's transaction pooler cannot keep prepared statements.
    prepare: url.port !== '6543',
    connect_timeout: 8,
  }
}

export function connect(databaseUrl: string, max = 10) {
  return postgres(databaseUrl, {
    ...connectionOptions(databaseUrl),
    max,
    idle_timeout: 20,
    onnotice: () => {},
  })
}
