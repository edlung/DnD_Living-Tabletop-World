# Offline Lighthouse · travel encounters · 2026-12-19

Read the [assessment](../../OFFLINE_ROAD_2026-12-19.md) and [repeatable checks](../../../scripts/offline-table/verify-road.mjs) first. These local runs used synthetic parties and local connections. Preserve this evidence.

- `before-*.jpg` shows the camp edition. The other images show the new kits. [mixed.json](mixed.json) summarizes the forest net, [combat.json](combat.json) the ambush by the pier. TV measurements in `mixed.json` give top, bottom, font size and horizontal overflow in CSS pixels. The first run recorded counts of readable guest responses to `/link` and inspected book requests. No raw traffic, invitation codes or player saves are stored.
- [cards.json](cards.json) covers all d6/d4 combinations, risk boundaries, all twelve situations, one custom situation, a permitted reroll and the history limit. Face selection was controlled inside a separate test context for the coverage check. Other scenarios used the normal dice.
- [layout.json](layout.json) measures controls in the encounter dialog at eight viewport sizes with long input. [recovery.json](recovery.json) covers six slots in each edition and the prior backup format. [routes.json](routes.json) summarizes both full campaign walks.
- [reconnect.json](reconnect.json) separates the initial WebKit timeout, four isolated reruns and rapid reload stress. A successful turn check and a browser error can occur in the same reload.
- [archives.json](archives.json) compares the delivered packages against the exercised ZIPs and assembled files. [changes.json](changes.json) records the base commit and file hashes for this work in the existing working tree.
