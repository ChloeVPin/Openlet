<img src="public/icon.svg" alt="Openlet" width="64">

# Openlet

Free, open-source flashcards with FSRS spaced repetition. Study modes, deck import, folders, classes, public sharing, and account-backed sync, without the paywall.

## Run

```sh
pnpm install
cp .env.example .env
pnpm dev
```

Needs Node.js 20 or newer, pnpm, and a Supabase project. Fill in the database and Supabase values from [`.env.example`](.env.example) before using accounts or sync.

## Build and test

```sh
pnpm build
pnpm lint
pnpm test
pnpm format:check
```

Database changes live in [`drizzle/`](drizzle/). Apply them only to the intended Supabase project.

## Docs

Source routes are in `src/routes/`, the data layer in `lib/`, and the FSRS implementation in `lib/fsrs.ts`. [SECURITY.md](SECURITY.md) covers security reports.

## License

[MIT](LICENSE)
