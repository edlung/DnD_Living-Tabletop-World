# Work Order — Offline Stage 1210: the local client's frame

Authority: the owner's «Приступай к интеграции в проект» of 2026-11-29 and his answers to the plan's
questions (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `integration`): Stages 1210–1260 in a row,
each in its own pull request; the iPad with LTW DM first; all 55 books as packs with one starter book
in the app; the workshop and AI out of the product. Program `docs/OFFLINE_TABLE_PLAN.md` §8 and §10.
Branch `claude/offline-1210-frame`, stacked on the demo's branch `claude/offline-table-astra-dice-all`.

Stage numbers 1200 and 1210 are also used by another program (the book's second pass, PRs 103–104);
this program's documents are named `OFFLINE_<stage>`.

## Deliver

1. **`packages/dice`** (`@ltw/dice`): the dice's shared parts moved out of `apps/web` unchanged —
   the solids, the landing (labels so the top face shows the value), the mesh, the physics
   (cannon-es) and the synthesized knocks — with their tests. `apps/web` imports them from the
   package; its full-screen engine and face labels stay where they are until Stage 1270.
2. **`apps/table`** (`@ltw/table`): the local client grown from the demo's code (TypeScript modules
   and Vite, no React; plan §8 as amended): the start screen becomes the shelf of installed books;
   the DM's book, the TV and the player's card as in the demo; its own `tsconfig`, lint coverage,
   `AGENTS.md` and a context-map entry.
3. **Book packs.** A pack is one book: `book.json` (the demo's campaign shape plus a `pack` header
   with id, title, version and the pack format) and its pictures. A `.ltwbook` file holds a pack
   in one piece (a small header and the files one after another; no zip library). The builder
   `scripts/table-packs/build.ts` (Node, sharp) makes packs from the repository; in this stage it
   reads the two books the demo reads, and Stage 1220 opens it to all 55.
4. **Installed books.** The app ships with one starter book (`lighthouse`) as static files; other
   books are added from a `.ltwbook` file and kept in the browser's IndexedDB on the device; a book
   can be removed. Pictures of an installed book are served from the device.
5. **State on the device**: the place in each book, the ribbon, fights, heroes' hit points and slots
   (the demo's `localStorage` keys) with **export and import as a file**.
6. **Offline**: a web manifest and a service worker that keeps the app and the starter book after
   the first open, so the second open works without a network.
7. **Checks and CI**: unit tests of the pack format, the path rewriting and the state file; the
   table's build and a browser journey (open the starter book, install a second book from a file,
   reload offline) in CI beside the online product's jobs.

## Boundaries

The online product keeps working: no route, server, contract or migration changes; `apps/web`
changes only its imports of the moved dice files. No paid provider calls; no text written by a model.
Nothing is merged, deployed or switched off.
