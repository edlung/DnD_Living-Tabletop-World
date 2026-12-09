# Playtest fixes, findings 1–11 — completion report

Owner record `reviews/OWNER_TABLE_PLAYTEST_2026-12-09.json` («Чини 1–11»); findings in
`reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`; work order
`work-orders/TABLE_PLAYTEST_FIXES_2026-12-09.md`; decisions in ADR 0111. Four pull requests stacked
from main 42184f40. Nothing is merged or deployed.

## What changed

| №   | Finding                                                                   | Now                                                                                                                                                                                                                   | Where                                                                  |
| --- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | The phone's throw never closes and covers the DM's request                | The throw goes by itself about 3.5 s after the dice are still; the result stays as a line in the card's head («Выживание 17 · 14 + 3 = 17»)                                                                           | `player/card-last.ts`, `card.ts`                                       |
| 3   | Damage to a phone's hero never reaches the phone                          | The fight sends «−5 хитов — урон от мастера»; the card offers «Принять −5» or «Другое число» and changes its own hit points                                                                                           | `dm/tell-hurt.ts`, `dm/fight-hurts.ts`, `player/card-hurt.ts`          |
| 4   | «Мастер увидел просьбу» before the DM saw it                              | The card says the call went; «Мастер увидел просьбу о паузе.» only after the DM's «Понятно», in the open sheet too; the book's notice stands above every slip and rings the TV's miniature                            | `player/card-pause.ts`, `card-hand.ts`, `dm/phones.ts`                 |
| 2   | Damage dropped silently when the turn passes                              | «Урон 4 ждёт цели. Ход не передан…»: choose a target or forget the damage                                                                                                                                             | `dm/fight-owed.ts`                                                     |
| 10  | Heroes without a phone kept only after a press per hero per fight         | The book keeps such a hero from the fight's start («ведёт мастер») and can roll the hero's weapons                                                                                                                    | `dm/fight-attacks.ts`, `fight-store.ts`                                |
| 5   | «Дальше» disappears with the last step                                    | The transition and «Дальше: …» stay under a ticked last step                                                                                                                                                          | `dm/script.ts`                                                         |
| 6   | The DM loses the place                                                    | «История» opens the last scene; a clue, a person, a hero and a fight show «К сцене «…»»; «Закрыть итог» returns to the scene; the evening's list marks played scenes and the current one                              | `dm/back.ts`, `dm/place.ts`                                            |
| 9   | A «Бросок» step has no button                                             | The step carries the ways its words name, «Попросить бросок на телефоне» and «Бросить себе к20»                                                                                                                       | `dm/step-roll.ts`                                                      |
| 11  | The DM does not see a player's roll                                       | «Бран Дубовый Щит · Выживание: 17 против Сл 12 — успех» in the tray's log (with a mark while it is closed) and under the step                                                                                         | `dm/heard-roll.ts`                                                     |
| 8   | The book is taller than a tablet's screen                                 | No page scroll at 1280 × 800, 1194 × 834, 1024 × 768 and 901 × 700; thirteen bookmarks fit; the tray is one row                                                                                                       | `styles/frame.css`                                                     |
| 7   | The book says death saves are not rolled, the card and the book roll them | A per-book setting (`rules.deathSaves: false`, set for «Сломанное колесо»): unconscious at 0, up with 1 after the fight — on the card, in the DM's fight, on the rules page, in «Как играть» and on the printed sheet | `player/death.ts`, `dm/fight-gentle.ts`, `scripts/table-packs/book.ts` |

## Choices the session made (the owner's to overrule)

1. **Death saves are a setting of a book, not a change of «Сломанное колесо»'s text.** The other
   way to remove the contradiction was to delete the sentence from the book; the setting keeps the
   author's gentler rule for a first evening and lets any other book say the same.
2. **A roll step shows only the ways its own words name.** All six ways of a scene's check under
   the first «Бросок» step read as noise in the replay.
3. **A fight's summary has one way out.** A second button «К сцене …» beside «Закрыть итог» did
   the same step and was removed after the layout audit.
4. **The book's verdict on a player's roll is advice.** It is shown to the DM only; nothing goes
   back to the card.

## How it was checked

- Unit tests beside the modules: `pnpm run test`.
- Journeys on Chromium and iPad WebKit: `tests/table/playtest-phone.spec.ts`,
  `playtest-fight.spec.ts`, `playtest-scene.spec.ts`, `playtest-frame.spec.ts`,
  `playtest-death.spec.ts`; the journeys the changes touched (`hand`, `book-knows`, `belongings`,
  `scene-steps`, `told`, `journal`, `fight`) were brought along.
- A replay in a browser of the evening of «Сломанное колесо» that produced the findings: the DM's
  book at 1280 × 800 and a phone at 390 × 844 over a local relay, each of the eleven paths walked
  by hand.
- The layout audit (`ui-layout-audit`) over the changed screens at 1440, 1280, 1024, 766 and 390 px,
  day and night, and the card at 390, 320, 768 and 832 × 400: the screenshots were looked at. Found
  and fixed there: the ways of a check inside a step lost contrast on the night page; the second
  button on a fight's summary.
- `pnpm validate` on the top of the stack (format, lint, types, context budget, unit tests, build,
  the floor, every journey).

## Not checked, and open risks

- No real tablet, phone or TV: every check ran in desktop Chromium and Playwright's iPad WebKit.
- The 55 published books were not rebuilt for the shelf: until they are, «Сломанное колесо» on the
  site keeps the ordinary death saves. A hero's QR made before the change also keeps them.
- The audit's remaining remarks are older than this work and were left: small type in the fight's
  miniature of the TV, a few labels on the night page under 4.5:1 («Загадка вечера», «Раунд»), the
  card's dice bar over a heading at 320 px.
- An older card with a newer book hears neither `hurt` nor `paused`: the table says both aloud, as
  before.
- Findings 12–28 are untouched.
