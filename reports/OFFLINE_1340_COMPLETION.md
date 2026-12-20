# Offline Stage 1340 — the fight, worked through: completion report

Work order `work-orders/OFFLINE_1340.md`, ADR 0078, the owner's answers
`reviews/OWNER_TABLE_FIGHT_2026-12-01.json`. Branch `claude/offline-1340-fight` from `main` 14a43766.

## Кратко по-русски

Бой в книге мастера теперь полноценный. «Начать бой» раскладывает его на весь лист книги: сверху
раунд и лица в порядке хода («Ходит»), карта занимает остальное, рядом (на узком экране — под картой)
карточка выбранной фигуры. Атака противника: нажать атаку, потом цель — книга сама бросит, учтёт
преимущество или помеху от состояний и дистанции, укрытие цели, скажет «попадание», «промах» или
«критическое попадание» против КД; урон — одна кнопка, крит удваивает кости; снять хиты — ещё одна.
Если цель дальше, чем достаёт атака, книга сначала говорит об этом. Атака героя приходит с телефона
игрока сама (или мастер вводит число), мастер указывает цель. Урон, лечение и временные хиты любым
числом; 15 состояний 5e на раунды (снимаются сами в конце хода существа), концентрация со Сл
проверки после урона, спасброски противника одной кнопкой. Подкрепление или человек книги
вступает в бой посреди боя, фигуру можно убрать, ход — отложить. На карте видно, куда фигура может
дойти, и докуда бьёт её атака; трудная местность и укрытия из книги. Журнал боя и итог: раунды, кто
пал, кто сколько нанёс и получил. Хиты героев приходят в книгу с телефонов игроков (когда есть
интернет); на нуле хитов карточка героя ведёт спасброски от смерти, падение и смерть видны в книге.
Телевизор показывает состояния под фигурами и последнюю строку боя, но никогда хиты противников.

## What changed

- Rules, pure and tested: `apps/table/src/fight/conditions.ts`, `rules.ts` (+ `rules.test.ts`).
- The fight's state: `dm/fight-state.ts` (damage, healing, temporary hit points, conditions with
  rounds, concentration, joining, leaving, delaying, heroes' statuses, the log), `fight-summary.ts`.
- The sheet: `dm/fight.ts`, `fight-sheet.ts`, `fight-slip.ts`, `fight-ui.ts`, `fight-store.ts`,
  `fight-drag.ts`, `fight-heard.ts`; `book.ts` lays one sheet across the spread (`SpreadView.sheet`);
  the tray's throw returns its roll and can close by itself (`dice-stage.ts`, `tray.ts`).
- The TV: conditions under figures, the last public line (`tv/views.ts`).
- The card: death saving throws (`player/death.ts`), the hero's status sent to the room after a
  change and every 30 s (`player/card.ts`, `remote/status.ts`, `remote/relay.ts`).
- The relay: `POST /relay/v1/rooms/<room>/status`, limits 150 posts a minute per address and 240
  per room (a whole table shares one home address).
- Old fights saved by Stage 1250 open with the new fields empty (`fight-store.ts`).
- Docs: ADR 0078, `ARCHITECTURE_INVARIANTS.md` 6, `docs/AI_CONTEXT_MAP.md`, `apps/table/AGENTS.md`,
  `apps/relay/AGENTS.md`, `docs/OFFLINE_EVENING_RU.md`, `docs/OFFLINE_TABLE_PLAN.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

| Check                                                                     | Result                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit tests (`pnpm test`)                                                  | 271 pass (rules 13, the fight's state 13, the status message 2, the relay's status route 1 new)                                                                                                                                       |
| Table journeys (`pnpm run test:table`)                                    | 52 pass, Chromium and iPad (WebKit); new: the whole fight on the sheet and the TV, reach after a move, a phone's hit points, fall, death and attack reaching the fight                                                                |
| Typecheck, lint, format, context budget                                   | Pass                                                                                                                                                                                                                                  |
| `ui-layout-audit` at 1440, 1024, 766, 390, 320; TV 960 and 1920; card 390 | Own findings fixed (tool words at 1024, text under 12 px, scroll edges, the phone's head, the death buttons' edge and height); left: bookmarks' words, the corner TV miniature, «Преим./Помеха» on the card — there before this stage |
| Looked at in the browser                                                  | Lighthouse: a foe's attack after moving it to its target, a hero's typed attack and damage, a condition for two rounds ending, a creature joining, 16 figures, the summary, the TV                                                    |

## Found and fixed on the way

- A phone sent a status on every «−1»: the relay's 60 posts a minute per address ran out and every
  later roll of the table was refused. Now one message a moment after the last press, and higher
  limits.
- On a narrow screen the fights bookmark opened «Читать» while «Начать бой» was on «Стол»: the
  button is now on the first page too.

**Not verified.** The relay's new route on the VPS (not deployed); a real table with phones on one
Wi-Fi; the native apps (they do not use the relay); books other than Lighthouse in the browser (the
rules read every book's data shape: saves, ranges, cover and difficult ground are present in all 175
fights).
