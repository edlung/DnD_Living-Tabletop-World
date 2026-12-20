# Offline Stage 1410 — the subclass on the card: completion report

Authority: the owner's «выполняй 1-3» of 2026-12-02 (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`),
work order `work-orders/OFFLINE_1410.md`, ADR 0085. Branch `claude/offline-1410-subclasses` from main
6fb4d031.

## What changed

- **`player/subclass.ts`**: the SRD 5.2.1 subclass of each library class from the 3rd level —
  Champion, Thief, Life Domain, Evoker — and its features by level with the hero's numbers
  (Improved/Superior Critical, Remarkable Athlete, Heroic Warrior, Survivor; Fast Hands,
  Second-Story Work, Supreme Sneak, Use Magic Device, Thief's Reflexes; Disciple of Life, the
  domain's spells, Preserve Life, Blessed Healer, Supreme Healing; Evocation Savant, Potent Cantrip,
  Sculpt Spells, Empowered Evocation, Overchannel). Every library hero is 3rd level, so every one
  shows its subclass at once.
- **The card**: «Воин, 3 уровень · Чемпион» in the plate; the panel «Умения класса и подкласса»
  with each subclass feature marked; a Champion's attack on 19 says why it is critical under the
  total (gold like a natural 20); initiative and Athletics thrown with advantage (cancelled by a
  disadvantage as usual); the Survivor's death saves with advantage, 18 counting as 20; a Life
  cleric's Healing Word with Disciple of Life.
- **Healing Word** heals 2к4 + modifier (SRD 5.2.1); the card and the spell's line said 1к4.
- **The DM's fight**: a hero's attack heard from the phone carries the d20's face; a Champion's
  19 is a critical hit, and the slip says «19 на к20, Чемпион».
- **The DM's hero page and the TV** say the subclass in the class line.
- Docs: ADR 0085, work order, owner record, `apps/table/AGENTS.md`, `docs/AI_CONTEXT_MAP.md`,
  `docs/PROJECT_WORKFLOW.md`.

## Checks

- format, lint, typecheck, context budget — pass; unit tests 327 pass (new `player/subclass.test.ts`).
- Journeys, Chromium and iPad WebKit: the whole table suite, 86 passed (6 skipped as before); three
  new in `tests/table/subclass.spec.ts` (the Champion's card and initiative with advantage; the
  Life cleric's 2к4 + 6; a forced 19 on the phone is critical there and in the DM's fight).
- Layout audit of the card at 320, 390 and 768 px: the subclass tag raised to 12.5 px after the
  audit; the remaining warnings (the 24 px advantage buttons, small print elsewhere) were there
  before.

## Not verified

- A table that plays another subclass than the SRD's (the card would show the Champion's lines).
