# Offline Stage 1550 — a card says whose turn it is: completion report

Authority: `reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, work order
`work-orders/OFFLINE_1550.md`, ADR 0095. Branch `claude/offline-1550-your-turn` from main
`71a37160`. The first of the stack of Stages 1550–1590.

## What changed

- **The relay** (`apps/relay/src/hub.ts` `readTell`, `server.ts`): `POST …/tell` to the cards'
  side of a room — the envelope `{ v, campaign, kind, to, body }` checked, the body passed as it
  is under 4 KiB. The stages after this one use the same route.
- **The client's side** (`remote/tell.ts`, `remote/relay.ts` `sendTell` and the cards' stream):
  a card takes its own book's word, for its hero or for all.
- **The turn** (`remote/turn.ts`): `turnOf` makes it from a fight — the round, the acting figure's
  name, the hero whose turn it is, the hero right after, figures out of the fight passed over —
  and `readTurn` reads it anew on a card. `dm/tell-turn.ts` sends it from `fight-store.ts` `save`:
  0.3 s after a change, every 20 s while the fight goes on, «no fight» at its end.
- **The card** (`player/card-tell.ts`, `styles/turn.css`): the line under the header, sticky —
  «Ваш ход!», «Вы следующий — ходит …», «Ходит …», the round; the phone hums once on its own turn;
  the line goes when the fight ends or 75 s pass with no word.

## Checks

- Relay: `server.test.ts` — the word reaches the cards only, the envelope's wrong shapes are
  refused, the size limit holds (17 tests in the relay).
- Client: `remote/turn.test.ts` — the turn made from a fight, no number in it, read anew, the
  card's word for its hero, a word for another hero or book not taken.
- Journey `tests/table/turn.spec.ts` (Chromium and iPad WebKit, the relay running): the line is
  hidden with no fight; a fight begins and it names the round; turn by turn it says exactly
  «other», «next» or «yours» for the hero's phone; the fight ends and the line leaves.
- The full validation and the layout audit are run once for the stack and reported with the last
  stage.

## Not verified

- The hum on a real phone (iOS Safari has no vibration; Android Chrome has).
- A phone asleep in a pocket: the line comes back within 20 s of waking, by the book's repeat.

## Limits

- Needs the internet on the book and the phone; the native apps have no relay.
- No sound on the phone's own turn beyond the hum.
