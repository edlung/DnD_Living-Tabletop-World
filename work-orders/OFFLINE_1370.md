# Work Order — Offline Stage 1370: search in the book, notes in the margins

Authority: the owner's «Следующий этап» and his choice of 2026-12-01
(`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`), ADR 0081. Branch
`claude/offline-1370-find-notes`.

## Deliver

1. Search in the DM's book: «Поиск» among the bookmarks and the «/» key open a slip over the book;
   results as the DM types (two letters at least), each with its kind, where it is and a snippet
   with the match marked; case, «ё» and spaces do not matter; a title that starts with the query
   comes first. Scenes, evenings and their endings, people (their card opens), places, heroes,
   fights, clues (their place on the page flashes), handouts and the DM's notes. Enter opens the
   first result, ↓ goes to the list, Escape closes and gives the focus back.
2. Notes in the margins: «Заметка» in the left folio opens a slip with a field; the note shows at
   the top of the left page in the DM's hand with a pen to change it; an emptied note or «Убрать
   заметку» takes it off; Ctrl/⌘+Enter saves. One note a spread, kept by what the spread is (an
   evening's scene, a fight), on the device, in the state file; never on the TV.
3. Unit tests for the index and the search; journeys for the search and the notes; the slips looked
   at 1440 and 390 px.

## Boundaries

No merge, no deployment. Notes do not travel to phones or the TV. The search does not search the
reference's rules text.
