# Work Order — Offline Stage 1230: the TV

Authority: as Stage 1210 (`work-orders/OFFLINE_1210.md`; the owner's answers of 2026-11-29: the iPad
with LTW DM first). Program `docs/OFFLINE_TABLE_PLAN.md` §3 and §10. Branch `claude/offline-1230-tv`,
stacked on `claude/offline-1220-books`.

## Deliver

1. **LTW DM's external screen fed by the book**: the table client inside LTW DM tells the shell which
   book is open (`table-tv`); the TV window shows that book's TV screen (`#tv-<book>`) in the
   default data store; the shell carries the book's and the TV's messages both ways
   (`table-state` → `table`), unread, so pictures, calls to roll, fights and public rolls reach the
   external screen. Bridge cases in `apps/native-shim/cases.json`; Swift, Kotlin and the web
   client's parsers alike; ADR 0070 amended.
2. **The TV in the shell** shows no buttons or hint (nobody touches it); before a book is chosen
   the TV window's `/display` is a quiet title, never the shelf.
3. **In a browser** the TV stays as in the demo: a second window placed on the other screen where
   the browser knows the screens (Window Management API), the TV in the DM's tab, the corner
   preview and the miniature.
4. Journeys for the bridge (a stand-in shell) and the quiet screen; the iPad simulator walked.

## Boundaries

As Stage 1210. The online product's TV (`/display`, pairing) is unchanged.
