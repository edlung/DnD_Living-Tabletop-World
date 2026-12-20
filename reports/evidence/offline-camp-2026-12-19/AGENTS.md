# Offline Lighthouse · stops and provisions · 2026-12-19

Read the [assessment](../../OFFLINE_CAMP_2026-12-19.md) and [repeatable regression](../../../scripts/offline-table/verify-camp.mjs) first. This directory records synthetic local browser sessions. Preserve the evidence from this run.

- `before-*.jpg` shows the earlier weather edition. The remaining captures come from the extracted replacement kits. The stop under the awning and the stop by the old lighthouse are separate runs. [two-books.json](two-books.json) and [stale.jpg](stale.jpg) cover a third stop in two tabs of the same offline book.
- [mixed.json](mixed.json) summarizes the latter run with one local relay, Chromium book and display, and three isolated WebKit player contexts. Response counts cover readable guest responses to `/link`. No raw requests, session keys or user saves are stored.
- [layout.json](layout.json) records the camp dialog at initial scroll. Heights are CSS pixels. [recovery.json](recovery.json) covers slot separation, pre-camp saves and write failures. [routes.json](routes.json) summarizes the two campaign walks.
- [archives.json](archives.json) compares the final packages, their manifests and the assembly to the exercised ZIPs.

Screen sizes, touch input and connection interruption were simulated on the development computer.
