# Work Order — Offline Stage 1320: keeping the table's data

Authority: the owner's «Yes, all four» of 2026-11-30 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`,
`gaps`, gap 3). Branch `claude/offline-1320-keep`, stacked on Stage 1310.

## Deliver

1. In a browser the client asks to keep the site's data (`navigator.storage.persist`) at every load.
2. The shelf says where the state stands: in the app; kept by the browser; on an iPhone or iPad in
   Safari off the Home Screen (cleared after 7 days without a visit — add it to the Home Screen);
   or clearable when space runs short.
3. When the table changed since its last save (any kept value: a page, a fight, hit points, a
   level), the shelf asks the DM to save the state to a file; saving clears the reminder.
4. A journey for the reminder.

## Boundaries

The browser decides whether to keep the data; the client can only ask and say so. Saving to a file
stays the DM's press: a page cannot write files on its own.
