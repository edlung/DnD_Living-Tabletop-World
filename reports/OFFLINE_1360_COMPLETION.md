# Offline Stage 1360 — the purse, conditions on the card, a pause, awake screens: completion report

Authority: the owner's «продолжаем» and «И то и другое» of 2026-12-01
(`reviews/OWNER_TABLE_COMFORT_NEXT_2026-12-01.json`), work order `work-orders/OFFLINE_1360.md`,
ADR 0080. Branch `claude/offline-1360-table-comfort` from `main` 63ec95fc (PR 142 merged and
deployed first: release `/opt/ltw-table/releases/63ec95fc`, live-checked).

## What changed

- **Purse** on the hero's card: five coins given and spent on the keypad sheet, a refusal in words
  when the purse holds less, the total in gold; long sums get smaller figures on a phone.
- **Found things** under the book's equipment: name and note on a sheet, changed and taken off
  there; the name is required (the field says so).
- **Conditions** under the hit points: tags open a sheet with fourteen conditions, Exhaustion 0–6
  and concentration (its rule shown). The card's d20 rolls take Exhaustion's −2 a level; attacks get
  disadvantage from Blinded, Frightened, Poisoned, Prone, Restrained and advantage from Invisible;
  checks disadvantage from Poisoned and Frightened; the two cancel. The line under the tags says
  what the card counts. Speed follows Exhaustion and the stopping conditions. A Long Rest takes one
  level of Exhaustion and the Unconscious.
- **Pause**: «Пауза» in the card's header when the phone joined a room; the relay's new
  `POST …/pause` passes `{v, campaign}` only; the book shows «Кто-то за столом просит паузу» at its
  top until «Понятно»; the phone says whether the book heard it.
- **Awake screens**: `awake.ts` holds a Screen Wake Lock for the book, the TV and the card and takes
  it again after the page was hidden (the TV's old one-time lock replaced).
- Found and fixed while checking: a sheet's first focus went to its close button (a selector list
  picks by page order); it now goes to the field, the keypad or the main button.
- Docs: ADR 0080, work order, owner record, `apps/table/AGENTS.md`, `apps/relay/AGENTS.md`,
  `docs/AI_CONTEXT_MAP.md`, `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget (251 files, none over 500 lines), unit tests 298 (new:
  `player/belongings.test.ts`, the Long Rest in `hero-state.test.ts`, the relay's pause in
  `apps/relay/src/server.test.ts`) — all pass.
- Journeys, Chromium and iPad WebKit: the whole table suite, 66 passed; three new in
  `tests/table/belongings.spec.ts` (purse and found things through a reload, conditions on an attack's
  formula and the Long Rest, the pause from a phone to the book without the hero's name).
- Looked at: the conditions sheet and tags, the purse, the found-thing sheet at 390 and 320 px (dark),
  the card at 1440 px.

## Not verified

- A real table with phones; the relay's new route on the VPS (not deployed); the wake lock on real
  devices (headless browsers do not grant it); the native apps.

## Open

- Deploying needs the static client and the relay's `src/` (hub.ts, server.ts) — the owner's.
- Still after the evening at a real table: subclass features, conditions the DM sets reaching the
  card, search in the book, «last time», a night page, the pace, notes, background sound.
