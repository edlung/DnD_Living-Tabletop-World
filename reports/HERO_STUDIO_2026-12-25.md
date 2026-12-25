# Report: a hero painted and written for one player

Work order `work-orders/HERO_STUDIO_2026-12-25.md`, ADR 0126. Branch `claude/hero-studio` from main a9db54249. Not merged, not
deployed; no key was put on any server.

## What there is now

- **`apps/studio`**, a small server: the owner's codes, a ledger with the month's limit, the heroes and their pictures, the two
  providers. The table works whole without it and says nothing of it where it does not answer.
- **The player's pages** (`#make-<id>.<pen>`): who, portrait, story, to the master. What is typed is kept on the phone and at the studio.
- **The master's page** «Герой игрока» behind the bookmark «Герои»: the code, the invitation, the hero to read, to take in or hand
  back, the figure, the two paths, a seat.
- **In the book**: the hero's own paths have the shape of the book's (ADR 0114), so their prompts stand on the scenes' pages, on the
  phone, on paper and at the evening's end; the way into the first scene stands in «Что понадобится сегодня»; portrait and figure
  are on the TV, in the fight and kept for an evening without a network; a table's saved file carries the hero.

## Made with the real providers

Six heroes in three books of different kinds, looked at beside the book's own: «Маяк Между Ветрами» (a fairy tale for eight-year-olds),
«Аббатство спящих шипов» (gothic), «Дождь по страховому случаю» (noir, no magic), and one story for «Корона из чужих костей». Two went the whole
way through the pages, from the invitation to the TV; one was a player who asked for the villain's name and a word written on the
portrait, and got neither.

| What       | How long                             | What it cost     |
| ---------- | ------------------------------------ | ---------------- |
| Portrait   | 35 to 39 seconds                     | $0.047 to $0.058 |
| Story      | 7 to 19 seconds                      | $0.016 to $0.031 |
| Figure     | 29 to 32 seconds                     | $0.052           |
| Two paths  | 1.5 to 2.4 minutes                   | $0.22 to $0.28   |
| **A hero** | about four minutes of waiting in all | **about $0.37**  |

The trials cost $1.80. That is to be written into the server's ledger when it is set up (`cli.ts note 1.80 "trials"`), since the owner
counts them into the month.

The trials asked OpenAI's model through OpenRouter. On the owner's word of the same day the studio asks OpenAI directly: the same model
and the same prices by the documentation, tried live the same evening with the owner's key: a portrait ($0.058, 41 s) and a figure on a transparent ground ($0.052, 34 s).

## On the site (2026-12-25, evening)

One hero was made on ltw.vardahei.tech from the invitation to the table: portrait 38 s, story 9 s, figure 33 s, paths 86 s; two and a
half minutes in all, $0.31. The studio takes 54 MB of memory at rest. What the run found: «она» was chosen beforehand on the page «Кто», the
trial player did not notice, and «седой рыбак» came out a woman in the portrait and in the story. Nobody guesses for the player now:
the way to the portrait opens with «она» or «он».

`/opt/ltw-studio/data` (heroes, pictures, codes, ledger) has no backup of its own yet, nor have the relay's tables beside it.

## Decided on the way (the session's, the owner's to overrule)

- Four portraits, four stories, three figures, three writings of the paths for one hero at most.
- The hero is counted against the code when the first thing is made, not when the invitation is.
- A hero nobody finished is dropped after 30 days.
- What a hero carries by the sheet is told to the painter, so that nobody gets a sword in a book without arms.

## What it does not do

Heroes for a story of the master's own (ADR 0124); a picture from a photograph; the native apps (they have no site to ask); ready
words between two heroes stay the client's. After the hero goes on to the next book, a tale takes the place of the woven path.

## Checks

- An independent reading of the server and the pages found twelve faults, all mended with a test each where a test can hold it: a paid
  picture that could not be used gave its try back, so one hero could have spent the month; a job could stay «being made» for ever; a
  lost answer could seat a hero twice; a late answer could take the player's words; the master was not shown two of the texts a player
  reads; handing a hero back threw away what was paid for.
- Unit tests 934 of 934 (53 of the studio). Types, lint, format, file sizes, the floor under old browsers.
- All 596 journeys in Chromium and WebKit before those repairs: 594 passed; the two that fell (iPad, a fight and a scene, on a machine
  loaded four times over) passed three times of three alone. After the repairs: the ten new ones in both browsers and the
  33 neighbouring ones in Chromium.
- The container image was built and started locally with a read-only file system; without keys it refuses to start.
- Measured layout audit at 2560, 1440, 1366, 768, 390 and 320 px, and every screen looked at.
- Not checked: a real phone with a real camera, a TV, an evening with people; the studio behind the site's own proxy.
