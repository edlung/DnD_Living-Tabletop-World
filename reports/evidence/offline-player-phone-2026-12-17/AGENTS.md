# Phone sheet check, 2026-12-17

Keep the captures and measurements for this revision intact. Start with [the assessment](../../OFFLINE_PLAYER_PHONE_2026-12-17.md). New regressions belong in `scripts/offline-table/verify-phone-sheet.mjs`.

- The paired WebKit screenshots use the old portable sheet and the updated sheet with the same hero, viewport and task. The item names and notes are test data.
- In `layout.json`, each row follows `sizes` in order. Compare each lower edge with the height available above the phone controls. The first seven sizes are portrait. The measurements are in CSS pixels.
- In `interactions.json`, rectangles are [left, top, width, height]. The skills count uses 375 × 667. The dice form uses 480 × 320. The satchel starts at 390 × 844 and turns to 844 × 390. Motion, accessibility and transfer probes are separate from the regular regression.
- `archives.json` records the two packaged editions. Build comparisons exclude the guide and checksum list created during packaging.
