# Work order: a hero painted and written for one player

The owner's words, 2026-12-25: «Я хочу добавить функцию создания индивидуального игрока с генерацией портретов и истории
персонажа, а также чтобы он гармонично вливался в книгу», and four answers on cards (`reviews/OWNER_HERO_STUDIO_2026-12-25.json`):
the player makes, the master accepts; paths of the hero's own through the book's scenes; by a code from the owner; $50 a month,
trials included. Branch `claude/hero-studio` from main a9db54249. ADR 0126. Not authorized: a merge, a deployment, keys on the
server, new builds of the native apps.

## What the owner gets

1. **An invitation.** The master enters the owner's code once, presses «Пригласить игрока» and shows a QR code.
2. **«Мой герой» on the player's phone.** Name, what the hero can do, looks; a portrait in the hand of this very book, up to
   four tries; a story tied to somebody or some place the table meets at once, to be mended by hand; «Отдать мастеру».
3. **The master's page.** The hero is read, taken in or handed back with a word. Once taken, the book paints a figure and writes two
   paths with prompts for scenes, the bond's other side and the way into the first scene: for the master alone.
4. **A seat like any other's.** The phone goes on to the hero's sheet by itself; the TV, the fight, the paper, the chronicle and
   the next book know the hero as one of the table's own.
5. **Money under a lid.** A ledger, a month's limit, a number of heroes a code, a number of tries a hero.

## In scope

`apps/studio` (new), `apps/table/src/studio/`, `grimoire/player/maker.ts`, `grimoire/master/made.ts` and the places a face, a path and a
saved file pass through; unit tests, journeys with stand-in providers, trials with the real ones; deploy files; map, ADR, report.

## Out of scope

Heroes for a story of the master's own (ADR 0124), pictures from a file or a photograph, changes to the scenes' texts, words between
two heroes written anew, the native shells.

## Done when

The journey passes in both browsers; no secret of a book is in anything a player starts or reads; no call is sent without a
reservation; a hero was made with the real providers in books of different kinds and looked at; `pnpm run validate` is green.
