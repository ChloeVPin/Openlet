/*
 * What the person hosting Openlet has set up, and plain words for when it is
 * wrong. Read when it is needed, so the same build runs anywhere.
 */

type Env = Record<string, string | undefined>

/** The names older copies used keep working. */
export function readSettings(env: Env = process.env) {
  return {
    databaseUrl: env.DATABASE_URL?.trim() ?? '',
    supabaseUrl: (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, ''),
    supabaseKey: (
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_ANON_KEY ||
      env.VITE_SUPABASE_ANON_KEY ||
      ''
    ).trim(),
    siteUrl: (env.SITE_URL || '').trim().replace(/\/+$/, ''),
  }
}

/** One sentence for every setting that is missing or cannot work. */
export function findSettingProblems(env: Env = process.env): string[] {
  const { databaseUrl, supabaseUrl, supabaseKey, siteUrl } = readSettings(env)
  const problems: string[] = []

  if (!databaseUrl) problems.push('DATABASE_URL is missing.')
  else if (!/^postgres(ql)?:\/\//.test(databaseUrl) || !URL.canParse(databaseUrl))
    problems.push(
      'DATABASE_URL should look like postgresql://user:password@host:5432/name. A password with special characters has to be percent-encoded.',
    )
  else if (databaseUrl.includes('[YOUR-PASSWORD]'))
    problems.push('DATABASE_URL still says [YOUR-PASSWORD]. Put your database password there.')

  if (!supabaseUrl) problems.push('SUPABASE_URL is missing.')
  else if (!/^https?:\/\//.test(supabaseUrl) || !URL.canParse(supabaseUrl))
    problems.push('SUPABASE_URL should look like https://your-project.supabase.co.')
  else if (supabaseUrl.includes('your-project'))
    problems.push('SUPABASE_URL is still the example. Use your own project’s address.')

  if (!supabaseKey) problems.push('SUPABASE_PUBLISHABLE_KEY is missing.')
  else if (supabaseKey.startsWith('sb_secret_') || roleOf(supabaseKey) === 'service_role')
    problems.push('SUPABASE_PUBLISHABLE_KEY holds the secret key. Use the publishable one.')

  if (siteUrl && !/^https?:\/\/[^/]+$/.test(siteUrl))
    problems.push('SITE_URL should be only the address, like https://cards.example.com.')

  return problems
}

/** The older Supabase keys are JWTs that name their role. */
function roleOf(key: string): string | undefined {
  try {
    return JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role
  } catch {
    return undefined
  }
}

/** Shown to whoever sees it: it says what to do and holds nothing secret. */
export class SetupError extends Error {
  override name = 'SetupError'
}

const DATABASE_PROBLEMS: Record<string, string> = {
  ECONNREFUSED: 'The database is not answering. Check DATABASE_URL, and that Postgres is running.',
  ENOTFOUND: 'The database’s address was not found. Check the host in DATABASE_URL.',
  CONNECT_TIMEOUT:
    'The database did not answer in time. If it is on Supabase, use the connection string called Session pooler.',
  ENETUNREACH:
    'The database cannot be reached from this network. If it is on Supabase, use the connection string called Session pooler.',
  '28P01': 'The database refused the password in DATABASE_URL.',
  '28000': 'The database refused the user in DATABASE_URL.',
  '3D000': 'The database named in DATABASE_URL does not exist.',
  '42P01': 'The database has no Openlet tables yet. Run: pnpm db:migrate',
  '42703': 'The database is from another version of Openlet. Run: pnpm db:migrate',
}
DATABASE_PROBLEMS.EHOSTUNREACH = DATABASE_PROBLEMS.ENETUNREACH!
DATABASE_PROBLEMS.ETIMEDOUT = DATABASE_PROBLEMS.CONNECT_TIMEOUT!
DATABASE_PROBLEMS.EAI_AGAIN = DATABASE_PROBLEMS.ENOTFOUND!

/** Turns a database error the host can do something about into a SetupError. */
export function explainDatabaseError(error: unknown): SetupError | undefined {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (e instanceof SetupError) return e
    if (/does not support SSL|ECONNRESET.*SSL/i.test(e.message))
      return new SetupError(
        'The database does not speak SSL. If you trust the network, add ?sslmode=disable to DATABASE_URL.',
      )
    const inner = e instanceof AggregateError ? e.errors : [e]
    for (const one of inner) {
      const known = DATABASE_PROBLEMS[(one as { code?: string }).code ?? '']
      if (known) return new SetupError(known)
    }
  }
}
