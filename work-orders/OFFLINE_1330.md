# Work Order — Offline Stage 1330: the library on the device

Authority: the owner's «Yes, all four» of 2026-11-30 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`,
`gaps`, gap 4: the books had no way onto a device but files built on a developer's Mac). Branch
`claude/offline-1330-library`, stacked on Stage 1320.

## Deliver

1. `pnpm run table:library`: the client with every book laid out (`--library`), each with its file
   list; the starter books first and named in `packs/precache.json`.
2. The service worker keeps only the starter books from the first open; any other book is kept for
   play without a network with one press («Сохранить для игры без сети»), into a cache no new build
   deletes; a newer version drops the older copy.
3. The shelf: search by name, five families of genres, party sizes, a count of what is shown.
4. LTW DM carries the whole library; LTW Player (iOS, Android) only the starter books.
5. Journeys for the filter and for keeping a book.

## Boundaries

Adding a book from a `.ltwbook` file stays. Hosting the web version is the owner's.
