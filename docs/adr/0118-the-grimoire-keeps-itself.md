# 0118. The master's book keeps itself for play without a network

- Status: **Proposed** 2026-12-23. The owner asked for the whole portal to be pleasant to use
  (`reviews/OWNER_GRIMOIRE_2026-12-23.json`, the last of his words there); every detail below is the
  session's and stays the owner's to overrule.
- Amended by ADR 0120: since the page is the only one, the offline worker keeps it and the starter book's dress;
  `ltw-grimoire` holds the other books' dresses, and `files.json` lists only those.
- Amends: ADR 0076 (play without a server), offline Stages 1210, 1330 and 1440 (what is kept and when).
- Context: `grimoire.html` was left out of the offline worker while it was tried beside the present
  client, so the new page did not open without a network at all, on a product whose name was «Стол без
  сети». Its files are large: 6 MB of the page's own, and 1 to 8 MB of each book's dress, 70 MB
  together. Put into the worker's list they would be downloaded by everyone who opens the present shelf.

## Decision

1. **The page keeps itself.** After its first screen is drawn it stores its own files (the page,
   scripts, letters, the pictures every book uses) in a cache of its own, `ltw-grimoire`.
2. **A book's dress is kept with the book**: when the master opens it, as offline Stage 1440 keeps its
   pack, or by «Сохранить для игры без интернета» on its title page. A book counts as kept when both
   its pack and its dress are whole.
3. **The build says what there is.** `grimoire/files.json` lists every file with a mark of its content
   (`scripts/table-packs/grimoire-files.ts`). Only what changed is fetched again; what a newer build no
   longer has is deleted once the new one is whole.
4. **One worker.** The present client's worker answers for `grimoire*` as well: the page and the list
   from the network while there is one, everything else from the cache first; what was fetched stays.
   The name of the cache does not begin with `ltw-table-`, so no worker, an older one included, clears it.

## Consequences

- The present client's first open does not grow: its list of files leaves the grimoire out as before.
- Whoever opens the new page downloads 6 MB more once, in the background, four seconds after the first
  screen; the present worker keeps the present client besides (its page is the same site).
- Phones of players still need a network for the code and for the table to hear them (ADR 0077).
- When the new page becomes the only one (step 8 of the plan) the two caches can become one.
