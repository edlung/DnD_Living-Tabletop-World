# Offline Stage 1350 — the hero's card at the table: completion report

Authority: the owner's «Делать сейчас» of 2026-12-01 (`reviews/OWNER_TABLE_COMFORT_2026-12-01.json`),
work order `work-orders/OFFLINE_1350.md`, ADR 0079. Branch `claude/offline-1350-player-comfort` from
`main` 77c8f1b3.

## What changed

- **Hit points by a number.** The number on the card opens a paper sheet with a keypad and «Урон»,
  «Лечение», «Временные» (digits and Backspace on a keyboard, Escape closes and gives the focus
  back). Temporary hit points show under the number, take damage first and do not add up; damage at
  0 is a failed death save; damage that leaves the maximum over kills at once. «−» and «+» stay.
- **Rests for every hero.** A panel «Отдых» with the Hit Point Dice left. The Short Rest sheet rolls
  a Hit Point Die (die + Constitution, at least 1; refused at full, at 0 or with none left, with the
  reason) and at «Отдых окончен» gives back short-rest uses. The Long Rest sheet lists what returns
  and asks first. The old «Долгий отдых» inside the spells' panel is gone (a Fighter or a Rogue had
  none).
- **Class features** (`player/features.ts`, SRD 5.2.1) for Fighter, Rogue, Cleric and Wizard at the
  hero's level: Second Wind (rolls, heals, spends a use), Tactical Mind, Action Surge, Indomitable,
  Sneak Attack (its dice by level), Cunning Action and Strike, Uncanny Dodge, Evasion, Reliable
  Talent, Channel Divinity with Divine Spark and Turn Undead/Sear Undead (spending a use), Blessed
  Strikes, Divine Intervention, Arcane Recovery (half the level in circles), Ritual Adept, Memorize
  Spell and the high-level ones. Uses are marks with «осталось N из M» and the rest that returns
  them; a pressed mark gives a use back.
- **Heroic Inspiration** as a switch beside the level, kept through a Long Rest.
- **The link.** The card keeps the relay's last answer: «Нет связи со столом: называйте результаты
  вслух» or «Книга мастера сейчас закрыта…» stays under the header while it lasts, a dot on «На ТВ»
  shows it, a check again after 10 s and on `online`. The DM's book: a badge on the TV's miniature
  with the heroes heard in the last 75 s (red «!» without a link), the words in the miniature's
  menu, a toast when a link is lost for 5 s and when it comes back.
- Docs: ADR 0079 (index rows for 0077–0079), work order, owner record, `apps/table/AGENTS.md`,
  `docs/AI_CONTEXT_MAP.md`, `docs/PROJECT_WORKFLOW.md`.

Files: `apps/table/src/player/{hero-state,features,card-parts,card-comfort}.ts` (new), `card.ts`,
`dm/phones.ts` (new), `dm/book.ts`, `dm/monitor.ts`, `remote/relay.ts` (`onLink`), `levels.ts`
(exports the hit die table), `styles/comfort.css` (new), `main.ts`.

## Checks

- `pnpm run format:check`, `lint`, `typecheck`, `context-budget` (243 files, none over 500 lines),
  `test` (291 unit tests, 19 new in `player/hero-state.test.ts`) — all pass.
- Journeys (`pnpm run test:table`, Chromium and iPad WebKit): the whole suite passes; four new
  journeys in `tests/table/comfort.spec.ts` (the Fighter's card end to end, the keyboard on the
  sheet, Rogue/Cleric/Wizard features and the level, the link on the phone and in the book). The
  closed-book journey in `relay.spec.ts` now expects the new words.
- Found and fixed while checking: on WebKit a Backspace on the keypad sheet took the page back
  (the key's default is now prevented); at 320 px the wider hit-point button and the inspiration
  switch made the card scroll sideways; a dice throw opened from the Short Rest sheet was made inert
  with the card.
- Layout audit (`ui-layout-audit`) of the Fighter's and the Cleric's card, the three sheets and the
  DM's book at 1440, 766×799, 390 (light and dark) and 320 px; screenshots looked at. Findings in the
  new parts fixed (text under 12 px in the badge and the temporary hit points). Remaining findings are
  on main already (spell slots of 22 px, «Преим./Помеха» 24 px tall, small labels on the ability
  tiles, the DM book's «Уровень героев» row and contents icon) or a false positive (a feature with a
  roll button counted as a misaligned row).

## Not verified

- A real table: phones on one Wi-Fi with the deployed relay; the native apps (no relay, so no link
  sign, by design) were not built.
- Books other than Lighthouse in the browser; the four classes' features were checked by unit tests
  for levels 1–20, the cards only for the Lighthouse heroes at levels 3 and 5.

## Open

- Deploying is the static client only (no relay change). Merging and deploying are the owner's.
- Later, after the evening at a real table: money and found items, conditions on the card,
  subclass features, a pause signal from a phone, search in the book, «last time», a night page, the
  pace, notes, background sound, keeping the screens awake.
