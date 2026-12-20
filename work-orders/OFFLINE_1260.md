# Work Order — Offline Stage 1260: the player's screen

Authority: as Stage 1210 (`work-orders/OFFLINE_1210.md`). Program `docs/OFFLINE_TABLE_PLAN.md` §5 and
§10. Branch `claude/offline-1260-player`, stacked on `claude/offline-1250-fight`.

## Deliver

1. **The hero arrives by QR code, offline**: the pack's builder writes each hero's sheet as a code
   (JSON, raw deflate, base64url; the library's longest 1.7 KB); the DM's Heroes page shows it,
   large on a press for the player's camera; the phone opens `#hero-<code>` and the card works with
   no network and without the book — with the book's portrait, painted dice and icons when the
   phone has that book. A code is checked field by field before it is trusted; a damaged one says so.
2. **The card for every hero of every book**: all 227 heroes of the 53 books opened by name and by
   code — name, six abilities, eighteen skills, no broken picture, no sideways scroll on a phone.
3. Rolls, hit points and slots on the phone as in Stage 1210 (kept on the phone, plan §5.4).
4. LTW Player carrying the client inside it is Stage 1280's (the native apps as offline shells);
   until then the phone opens the code in its browser, where the app keeps itself for offline use.

## Boundaries

As Stage 1210.
