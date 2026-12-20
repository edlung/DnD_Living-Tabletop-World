# «Пропавший караван»: Ravenford for one player, 2026-12-20

The owner's words: `reviews/OWNER_RAVENFORD_SOLO_2026-12-20.json`. Decision:
`docs/adr/0115-a-book-for-one-player.md`. Branch `claude/ravenford-solo` from
`claude/hero-paths-library` (PR 243, hero paths), so it can be merged only after that one.

## In scope

- The book `ravenford`: `fixtures/campaign-library/ravenford/`, `campaigns/fantasy-2026/ravenford/`,
  its controls `campaigns/interface/table-ui/ravenford/`. Three evenings, 14 scenes (one optional), 3 fights, three
  heroes, their paths and pacts; parties of one, two (with the DM's companion) and three.
- Two independent critics (Claude Opus 5.5, extra high; GPT-6.3-Astra, max) and the fixes that their
  findings need.
- Pictures: the curated Ravenford set (`fixtures/ravenford-ru/assets`) and new ones by GPT through
  Codex CLI; originals in `living-tabletop-world-art/ravenford-solo-2026-12-20`.
- The client: `rules.solo` in the pack, the title page, the shelf.

## Out of scope

Hollowmere; the old server's Ravenford (`fixtures/ravenford-ru` is only read); merging, deploying.

## Accepted when

The library's tests and text gates pass with 55 books; the journey
`tests/table/solo-ravenford.spec.ts` passes in Chromium and iPad WebKit; every page was looked at at
1440, 768, 766 and 390 px, by day and by night.
