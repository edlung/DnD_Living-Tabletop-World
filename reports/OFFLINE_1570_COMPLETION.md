# Offline Stage 1570 — the DM hands a player a thing and asks a phone for a roll: completion report

Authority: `reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`, work order
`work-orders/OFFLINE_1570.md`, ADR 0096. Branch `claude/offline-1570-hand-to-a-player` on
`claude/offline-1560-shorter-card`.

## What changed

- **The shapes** (`remote/hand.ts`): `readGift` and `readAsk` read every field anew — short
  texts, a known coin, a whole amount, a known skill or ability; a gift of nothing and an ask of
  an unknown roll are dropped. `askLabel` finds the card's own button; `giftWords` says a gift in
  a few words.
- **The book** (`dm/hand-ui.ts`, `styles/hand.css`): «Передать» among a hero's buttons opens the
  slip — «Находка», «Что это», «Монеты» with the five kinds, «Записка только этому игроку»,
  «Раздатка из книги»; «Попросить бросок на телефоне» under a scene's check opens the other —
  the way of the check when it has several, «Всех» or one hero. Each says how many phones heard.
  Shown only where the relay is.
- **The card** (`player/card-hand.ts`, `card-tell.ts`): a gift is taken once by its id; the thing
  and the coins are written through the purse's own functions; «От мастера» keeps notes and
  handouts with a button to throw each away; the notice in the head — «Мастер передал: …» with
  «Прочитать» and «Понятно», «Мастер просит бросок: …» with «Бросить» and «Не сейчас».

## Checks

- Unit tests `remote/hand.test.ts`: a gift's parts read anew, each wrong part dropped and a good
  one kept beside it; an ask of a known roll only, with no difficulty; the label of the card's
  button.
- Journey `tests/table/hand.spec.ts` (Chromium and iPad WebKit, the relay running): an empty slip
  sends nothing; a thing, 15 silver, a note and a handout go; the phone's notice, «Найдено», the
  purse («≈ 1,5 зм») and two letters in «От мастера»; a letter thrown away, the rest kept through a
  reload; an ask for «Интеллект (Анализ)» to one hero shows on the phone without a difficulty and
  «Бросить» throws «Анализ».
- The full validation and the layout audit are run once for the stack and reported with the last
  stage.

## Not verified

- A phone whose card was closed when the gift went (it hears nothing; the DM sends again).

## Limits

- Needs the internet on both sides; the apps have no relay and show no such buttons.
- The book cannot tell whether that very player's phone heard, only how many phones did.
- «От мастера» is not part of the book's copy of a hero.
