<img src="public/icon.svg" alt="Openlet" width="64">

# Openlet

Self-hosted, open-source flashcards with FSRS spaced repetition. Study modes, deck import, folders, classes, public sharing, and account-backed sync, without the paywall.

There is no official hosted instance: run your own copy anywhere that runs Node.js.

## Install

```sh
pnpm install
cp .env.example .env
```

Fill in the Postgres and Supabase values in `.env`. Needs Node.js 22.13 or newer and pnpm.

## Run

```sh
pnpm dev        # development server
pnpm build
pnpm start      # production server
```

## Documentation

Database changes live in `drizzle/`. Source routes are in `src/routes/`, the data layer in `lib/`, and the FSRS implementation in `lib/fsrs.ts`. [SECURITY.md](SECURITY.md) covers security reports. Terms of service and a privacy policy are the responsibility of each instance operator.

## License

[MIT](LICENSE)
