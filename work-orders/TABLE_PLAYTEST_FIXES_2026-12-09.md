# Playtest fixes, findings 1–11

Owner record `reviews/OWNER_TABLE_PLAYTEST_2026-12-09.json`; findings and proposed fixes in
`reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md` (the numbers are the report's). Scope: the table
client `apps/table` and its journeys; the relay's routes stay as they are (new words for the cards
are new kinds of `tell`, ADR 0095). Four pull requests, each stacked on the one before.

## 1. The phone (findings 1, 3, 4)

- The card's throw goes by itself a few seconds after the dice are still, as the TV's does; the
  result stays as a line in the card's head. «Закрыть» and Esc still close it at once.
- Damage the DM's fight deals a hero whose hit points the phone keeps goes to that phone as the
  book's word `hurt`: «−16 хитов — попадание: Разбойник 2», «Принять» or «Другое число». The phone
  stays the hero's authority (ADR 0088). The DM can send damage from such a hero's slip too.
- A call for a pause: the card says the call went; «Мастер увидел» only when the DM pressed
  «Понятно» (the word `paused` to every card, no name; only the asking card speaks). The book's
  notice stands above every slip, with a ring on the TV's miniature.

## 2. The fight (findings 2, 10)

- A turn does not pass over damage that was rolled or heard and not applied: the book asks to
  apply it or to forget it.
- A hero no phone ever spoke for is kept by the book from the fight's start; the book can roll
  such a hero's attack and damage.

## 3. The scene (findings 5, 6, 9, 11)

- «Дальше» and the transition stay in view when a scene's last step is ticked.
- The place is kept: «История» opens the last scene, a clue and a fight's summary lead back to
  the scene, the evening's scene list marks the played and the current one.
- A «Бросок» step carries its check's buttons.
- A player's roll is written in the DM's tray, with the difficulty of the check that was asked.

## 4. The frame and the rule (findings 8, 7)

- The book fits a tablet's screen (1280 × 800, 1024 × 768): no page scroll, the tray in one row.
- A book that says death saves are not rolled is obeyed by the card, the book and the printed
  sheet: unconscious at 0 hit points, up with 1 after the fight.

## Checks

Unit tests beside the modules, journeys in `tests/table/` on Chromium and iPad WebKit,
`pnpm validate`, the fixed paths replayed in a browser at the owner's sizes. No merge, no deploy.

## Status

Done 2026-12-09: all eleven findings, ADR 0111, completion report
`reports/PLAYTEST_FIXES_2026-12-09.md`. Waits for the owner's review and merge.
