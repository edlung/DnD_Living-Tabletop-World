# Campaign text tools

The standard is `docs/CAMPAIGN_TEXT_STANDARD.md` (owner request 2026-11-23). These tools read and
write only prose string values of `campaigns/**/source/*.json`. Keep reference fields (keys, ids,
links) unchanged. The audit also reads the two built-in Russian books after assembly.
Each series has its own builder for generated packages and HTML.

- `audit.py [slug]` — read-only findings: rules shorthand, internal keys, latin words, rules words
  in player text, texts below the standard's minimum, scenes without NPC dialogue, and individual
  lines over 300 words in a DM note (`dm-note-paragraph`). Exits 1 while
  anything is left. `exceptions.json` names the texts kept short or laid out on purpose (forms,
  charts, picture-card captions, battle setups), each with its reason; add one only with a reason.
- `python3 -B scripts/campaign-text/test_audit.py` covers read-aloud directions, agency, placeholders,
  rules language, private notes, routes and invalid input. When editing a finale, check both
  `end` and `ending` and keep alternate outcomes in `dmNote`.
- `fix_terms.py [--dry] [slug]` — deterministic rules-word and key fixes; run prettier after it.
- `dump.py <series>/<slug> [--part …]` — a campaign's prose as addressed lines.
- `apply.py <series>/<slug> <patch.json> [--force]` — replace addressed texts with checks.
