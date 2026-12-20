# Campaign story critique evidence (2026-11-30)

Spoilers throughout. Russian. One page per campaign in `campaigns/<stem>.md` (stem = campaign id with
`/` → `_`), the library-wide patterns in `library.md`. Raw data in `data/`: `critique/<stem>.json`
(critic findings with field addresses usable by `scripts/campaign-text/apply.py`), `verify/<stem>.json`
(independent fact-check verdicts; `refuted` findings are not real, `partly` carries the corrected
severity), `library-critique.json`, `library-stats.md`. Query one campaign at a time; never load
`data/` wholesale. Texts reviewed: main 93ddf094.

`fixes/<stem>.md` — the writers' notes on the repairs of the nine critical findings (2026-12-02):
what changed and why, what was checked, what did not fit the existing fields. The campaign pages
and `data/` describe the texts before those repairs.
