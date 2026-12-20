# Table controls painted for each book

The pictures a book's own controls wear at the table (offline client `apps/table`, Stage 1210): seven
dice with blank faces (`dice-d4` … `dice-d20`, `dice-d100` the percentile pair; numerals are printed
over them in code) and the icons of the six abilities and eighteen skills (`skill-<ability>`,
`skill-<skill>`). 120–128 px WebP with transparency.

Made by Codex CLI on 2026-11-29 in each campaign's own house style (its book set's style text and
reference pictures), at the owner's word («кубики в футере сделай красивыми сгенерированными»,
«навыки должны быть тоже с иконками»). Originals and prompts:
`~/Documents/living-tabletop-world-art/offline-table-dice-2026-11-29/` and
`offline-table-skills-2026-11-29/`. Offline Stage 1290 (2026-11-30) drew the other 51 books the same way, each set's к20 first and the
other dice after it (originals, prompts and `import.mjs` in
`~/Documents/living-tabletop-world-art/offline-table-books-2026-11-29/`): every library book has its
set. The newest book, `broken-wheel`, got its set with its book materials and ornament in offline
Stage 1780 (2026-12-03; originals, prompts and `import.mjs` in
`~/Documents/living-tabletop-world-art/broken-wheel-2026-12-03/table-ui/`). A book gets its set whole or not at all; books without a folder here fall back to drawn dice shapes and plain skill rows.

The table-pack builder (`scripts/table-packs/build.ts`) puts a book's folder into its pack as `ui/`.
