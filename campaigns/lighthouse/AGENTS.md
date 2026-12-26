# Маяк Между Ветрами

Scope: `work-orders/FAMILY_CAMPAIGN_2026-11-08.md`. `README.md` is the entry point. The party is
three players plus one adult DM; a fourth character is an alternative, not an automatically
controlled companion. Read session chapters individually. DM chapters contain major spoilers.

`source/` holds editable structured content. Its copies — the DM book and packages of
`fixtures/campaign-library/lighthouse/`, `assets/table-editions/`, `package.json`, `variants/` and the kept
HTML — are changed only with `scripts/campaign-text/` (`spread.py`, `steps.py`, `refs.py`), never by hand.
The client leans on this book in three places: `source/table-outcomes.json` names the consequences
(`if`) that exclude each other and the islands of free order, `apps/table/src/dm/postcards.ts` gives scene 1
of evening 12 its three postcards, and about fifty journeys of `tests/table/` play its scenes: evening 1 keeps
the order of its steps, and a changed step or title is looked for there.
The story's one secret (who stands in the Saved Minute, and that the First Star is her lantern) opens on evening 9:
no text the players hear or hold before it may say so. The rules of the last night stand on the sheet «Минута» alone.
`editions/lighthouse` is a separate portable edition; it takes this text with `node scripts/table-packs/lighthouse-edition.ts` (see `editions/AGENTS.md`). `assets/manifest.json`
records actual generated files, usage, reveal timing and hashes; `assets/AGENTS.md` controls art.
Player materials must not contain hidden motives, solution keys or future outcomes. Campaign
chapters are prepared possibilities; no player choice, discovery or victory is pre-recorded.
