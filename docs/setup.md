# Setting up Openlet

Openlet is one Node.js server. It needs a Supabase project for sign-in, and a Postgres database, which can be the one in that project.

## 1. The settings

Copy `.env.example` to `.env` and fill in three values. All of them are in your project on [supabase.com](https://supabase.com/dashboard).

| Setting | Where it is |
| --- | --- |
| `DATABASE_URL` | **Connect** at the top, then **Session pooler**. Put your database password in place of `[YOUR-PASSWORD]`. If it has characters like `#` or `&`, percent-encode them. |
| `SUPABASE_URL` | **Connect** shows it, like `https://abcd.supabase.co`. |
| `SUPABASE_PUBLISHABLE_KEY` | **Settings > API Keys**, the publishable key. The older `anon` key works too. Never use the secret one. |

Then build the tables. It is safe to run this again at any time.

```sh
pnpm db:migrate
```

## 2. Sign-in

In Supabase, under **Authentication > URL Configuration**, add this to the **Redirect URLs**:

```
http://localhost:3000/auth/callback
```

If Openlet will have its own address, add that one as well, like `https://cards.example.com/auth/callback`, and put `SITE_URL=https://cards.example.com` in `.env`.

People sign in with an email and a password, or with a link sent to their email.

**Emails.** Supabase's own email service only writes to members of your Supabase team, and only a few times an hour. For anyone else, either turn off **Confirm email** under **Authentication > Sign In / Providers > Email**, or [connect an email service](https://supabase.com/docs/guides/auth/auth-smtp).

**Google.** Optional. Turn it on under **Authentication > Sign In / Providers > Google** and follow [Supabase's guide](https://supabase.com/docs/guides/auth/social-login/auth-google). The button then appears in Openlet within a minute. There is nothing to add to `.env`.

**Only for you.** Once you have your account, turn off **Allow new users to sign up** under **Authentication > Sign In / Providers**. Openlet then hides the link to create one.

## 3. Start it

```sh
pnpm build
pnpm start
```

It listens on port 3000. Set `PORT` in `.env` for another one.

On a server, put it behind something that handles HTTPS, like [Caddy](https://caddyserver.com):

```
cards.example.com {
	reverse_proxy localhost:3000
}
```

There is no Docker image yet.

## Your own Postgres

Any Postgres works for the cards. Supabase is then only used for sign-in.

```
DATABASE_URL=postgresql://openlet:password@localhost:5432/openlet
```

Openlet uses SSL, except for a database on the same machine or one whose host name has no dot, as between Docker containers. Add `?sslmode=disable` or `?sslmode=require` to decide yourself.

When someone deletes their account, everything they made is deleted. With a separate database, Openlet cannot reach the sign-in itself: remove it in Supabase under **Authentication > Users**.

## Updating

```sh
git pull
pnpm install
pnpm db:migrate
pnpm build
```

Then start it again.

### From an older version

Older versions kept one schedule per card, for everybody, and had classes. `pnpm db:migrate` notices such a database and moves it over. Back it up first, with `pg_dump` or from the Supabase dashboard.

- Sets, cards, folders and stars are kept. Each card stays due on the day it was due.
- Classes are gone. A set can be shared by making it public.
- The old tables are not deleted. They move to a schema named `openlet_old`, and the command that removes them is printed at the end.
- If anything goes wrong, nothing is changed.

A database from before Openlet used Supabase cannot be moved. The command says so and leaves it alone.

The settings `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` keep working under their old names.

## If something is wrong

Openlet prints what it finds in the terminal, and shows the same on the page.

| It says | What helps |
| --- | --- |
| The database is not answering | Check the host and port in `DATABASE_URL`. From many networks, Supabase only answers through the **Session pooler**. |
| The database has no Openlet tables yet | Run `pnpm db:migrate`. |
| The sign-in service is not answering | Check `SUPABASE_URL`. Free Supabase projects pause when nobody uses them for a while: open the dashboard to wake yours. |
| That link didn't work here | Open the link in the browser that asked for it, and check the Redirect URLs. |
