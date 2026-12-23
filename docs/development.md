# Working on Openlet

```sh
pnpm install
pnpm dev          # http://localhost:3000, reads .env
pnpm typecheck
pnpm lint
pnpm test         # builds first, then runs everything
```

The tests need nothing else. They start a real Postgres of their own ([embedded-postgres](https://github.com/leinelissen/embedded-postgres)) and a small stand-in for Supabase Auth, and some of them run the built app the way `pnpm start` does.

## Where things are

| Place | What it holds |
| --- | --- |
| `src/routes/` | One file for each page |
| `src/components/` | What the pages are made of. `study-session.tsx` is the study screen |
| `src/lib/actions.ts`, `session.ts` | What the browser may ask of the server. Each one checks who is asking and what they send |
| `src/lib/data/` | The database queries. Every one that needs an account takes the person's id |
| `src/lib/scheduler.ts` | When a card comes back |
| `src/styles.css` | Every color, size and radius |

Database code must not reach the browser. The build fails if it would.

## Changing the database

Change `src/lib/db/schema.ts`, then:

```sh
pnpm db:generate  # writes a file to drizzle/, which belongs in the commit
pnpm db:migrate
```
