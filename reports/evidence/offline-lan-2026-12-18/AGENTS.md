# Local table evidence, 18 December 2026

See [the assessment](../../OFFLINE_LAN_2026-12-18.md). Keep these records tied to the two archive revisions in that report. Use `scripts/offline-table/verify-lan.mjs` for recurring tests and ephemeral loopback ports. Do not publish or expose the master’s files.

- `before.json` and `old-*.jpg` come from separate profiles using the previous file packages.
- `mixed.json` records an unpacked master package served on loopback to a Chromium book and TV and three WebKit touch profiles. Measurements are read from the rendered controls. Each viewport pair contains the viewport and document widths in CSS pixels. The aborted requests in the link-loss exercise are local test actions. The errors array records uncaught page errors.
- `mixed-*.jpg` are unmodified browser captures. The incorrect-code capture comes from the separate QR scan check using the same package. All numbers, synthetic sessions and loopback links in these captures are expired. No real campaign records, live addresses or persistent secrets are included.
- `routes.json` summarizes two disconnected file playthroughs via `verify-campaign.mjs`. `archives.json` records hashes, member counts, internal checksum verification and comparisons against the build. Rerun tests into a temporary folder. Preserve the existing evidence.
