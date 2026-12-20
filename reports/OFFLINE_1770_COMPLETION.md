# Offline Stage 1770 — the Druid's beast forms: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 1), work order
`work-orders/OFFLINE_1770.md`, ADR 0108 (§3). Branch `claude/offline-1770-beast-forms` on
`claude/offline-1760-fights-recounted`.

## What changed

- **poppler** installed on this machine through Homebrew (`brew install poppler`), and the SRD
  5.2.1 PDF's «Animals» read with `pdftotext` column by column (the two-column pages mixed the
  stat blocks when read whole).
- **«Облики зверей»** at the end of a Druid's features (`player/beasts.ts`, `card-parts.ts`):
  fourteen beasts — Крыса, Паук, Ястреб, Ездовая лошадь, Волк, Пантера, Гигантский барсук, Кабан,
  Чёрный медведь, Обезьяна, Крокодил, Бурый медведь, Лютоволк, Гигантский паук — by the Beast
  Shapes table (rating 1/4 and no flying from the 2nd level, 1/2 from the 4th, 1 and flying from
  the 8th), how many forms the Druid knows (4, 6, 8), each beast's armour class, speeds, notes and
  attacks with «Атака +N» and «Урон …» to roll. The Giant Eagle is a Celestial in 5.2.1 and is
  left out.

## Checks

- Format, lint, types; the full validation on the stack's top.
- New unit tests `player/beasts.test.ts` (2): the table by level and the numbers as written (the
  Wolf, the Brown Bear, every damage in the card's form).
- New journey `tests/table/beasts.spec.ts` (both browsers): Ася made a Druid sees four forms of
  rating 1/4, the Wolf at КД 12 and 40 фт, rolls its bite; at the 4th level the Black Bear comes.
- The card looked at in a browser at 766, 390, 320 and 1440 px: no finding in the new part.

## Limits

- The numbers were taken by hand from the extracted text, beast by beast; the unit test holds the
  few checked against the document, not all.
- Not merged, not deployed.
