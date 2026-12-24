# 0120. The Master's Book is the client

- Status: **Accepted** 2026-12-23 by the owner's words «Делаем основной»
  (`reviews/OWNER_GRIMOIRE_2026-12-23.json`); the details below are the session's and stay his to overrule.
- Amends: ADR 0076 (one client), ADR 0118 (what keeps the page without a network), ADR 0106 (where the check
  of a device stands), ADR 0088 (one cache of its own for the books' dresses).
- Context: for five steps the new interface lived at `grimoire.html` beside the present one, over the
  same packs, state and relay. Two interfaces doubled the build, the first open and every change, and
  the shared modules spoke the words of the older one, translated on the way.

## Decision

1. **One page, the same addresses.** `/` opens the Master's Book. A code on paper, a link in a chat, a
   bookmark, the wired screen of LTW DM and a saved game of the client before it open here unchanged; the
   state on a device needs no conversion, since both pages kept the same one.
2. **One worker, two caches.** The worker's list holds the page, the pictures every book uses and the starter
   book with its dress: 20 MB instead of 15. The other books' dresses (70 MB together) stay with their
   books in `ltw-grimoire`, which no worker clears. `grimoire/files.json` lists dresses only.
3. **A player who comes back meets the hero first.** On a device that led no evening, the first board is
   the hero's portrait and one seal, before any book.
4. **The old page is not kept as a fallback.** It is in the history of the repository. A fallback would keep
   the double cost and a second set of words; a fault is mended in the one page.
5. **Shared modules say the book's words**: the table, the chronicle, a hero's sheet. The layer that
   replaced words on the page is gone; it also changed words of a campaign that happened to match.

## Consequences

- After a deployment a device that opened the site before shows the older book once more, with the
  notice that the table was renewed; from the second open it is the new one (offline Stage 1540).
- The native apps carry the client inside: they show the new page only when they are built again.
- The first open grows by 5 MB, downloaded in the background after the first screen.
