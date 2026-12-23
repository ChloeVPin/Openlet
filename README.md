<img src="public/icon.svg" alt="" width="64">

# Openlet

Flashcards you host yourself, that come back just before you forget them.

![The Openlet library: the next card on top with a button to study 24 due cards, and a list of sets below](docs/library.webp)

Type your cards or import them, then study what is due. How well you knew a card decides when you see it again. To practice in between, turn the cards, write the answers, take a test or match pairs.

## Run it

You need [Node.js](https://nodejs.org) 24 or newer, [pnpm](https://pnpm.io/installation) and a free [Supabase](https://supabase.com) project, which handles sign-in and can hold the database.

```sh
git clone https://github.com/ChloeVPin/Openlet.git
cd Openlet
pnpm install
cp .env.example .env    # fill in the three values from Supabase
pnpm db:migrate
pnpm build
pnpm start
```

In Supabase, under Authentication > URL Configuration, add `http://localhost:3000/auth/callback` to the Redirect URLs. Then open [localhost:3000](http://localhost:3000) and create an account.

If a setting is missing, the page says which one. [Setting up](docs/setup.md) goes through every step, with Google sign-in, your own address and your own Postgres.

## Study

Space shows the answer. Then 1, 2, 3 and 4 stand for Again, Hard, Good and Easy, and each button says when the card will be back. Every answer is saved at once.

## More

- [Setting up](docs/setup.md), and moving from an older version
- [Cards](docs/cards.md): importing, sharing and how the timing works
- [Working on Openlet](docs/development.md)
- [Reporting a security problem](SECURITY.md)

## Credits

Timing by [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) (MIT). Icons by [Hugeicons](https://hugeicons.com) (MIT). [Figtree](https://github.com/erikdkennedy/figtree) by Erik Kennedy (OFL).

## License

[MIT](LICENSE)
