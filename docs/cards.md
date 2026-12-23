# Cards

## Importing

**New set > Import** takes pasted text or a file (`.csv`, `.tsv`, `.txt`, `.md`). You see how many cards it found before anything is added.

One card on each line, the term first:

```
la acera, the pavement
cruzar, to cross
```

A comma, a semicolon, a tab or a dash with spaces around it separates the two sides. In CSV files, a side can be in quotes and hold commas and line breaks. A first line of `term,definition` is skipped.

Markdown lists work with the definition under its term, or on the same line:

```markdown
- Mitochondrion
  - Makes most of the cell's energy
- Ribosome: builds proteins
```

So do Markdown tables, with the term in the first column.

From Quizlet, use Export and paste the text. From Anki, export the notes as plain text. Text comes along, pictures and sound don't.

A set holds up to 2,000 cards, and a side up to 2,000 characters.

## Exporting

**⋯ > Save as CSV** in a set gives you a file that spreadsheets, Anki and Openlet itself can read.

## When a card comes back

Openlet uses [FSRS](https://github.com/open-spaced-repetition/free-spaced-repetition-scheduler), version 6, with its standard values. After each answer it estimates how well you remember the card, and picks the day you would still have about a 90% chance of knowing it.

A new card you answer Good each time comes back after 10 minutes, then 2 days, 11 days, about 6 weeks and about 5 months. Again brings it back within minutes. The buttons show the wait before you choose.

- Cards that are due come first. When there are none, a session offers up to 20 new ones.
- A card that waits for days counts as due half a day early, so you can study a little earlier than yesterday.
- Editing a card keeps what you learned about it.
- Flashcards, Write, Test and Match are for practice. They never change when a card is due.

## Keys

| Key | What it does |
| --- | --- |
| Space or Enter | Show the answer, then Good |
| 1, 2, 3, 4 | Again, Hard, Good, Easy |
| Left, Right | The card before or after, in Flashcards |

## Sharing

**⋯ > Share** makes a set public. Anyone with the link can read it, and people with an account on the same Openlet can study it or save a copy to change. What each person learns stays their own. You can make it private again at any time.
