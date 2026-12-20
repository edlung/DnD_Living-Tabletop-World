# Work Order — Offline Stage 1430: printing to paper

Authority: the owner's «выполняй 1-3» of 2026-12-02 (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`),
ADR 0087. Branch `claude/offline-1430-print`, stacked on Stage 1420.

## Deliver

1. `#print-<book>`: a page to choose and print — the heroes' sheets (all of the table's party, one
   can be left out), the DM's memo, the handouts — with «Печать» (the browser's print or «Save as
   PDF»); the bar never reaches the paper; the choice stays on the device.
2. A hero's sheet on one A4 page at the table's level: the class line with the subclass, the
   numbers, abilities and saves, skills, attacks, class and subclass features with boxes for their
   uses, spells with slot boxes, items, boxes for hit points, Hit Point Dice, death saves,
   inspiration and coins, and the QR code that opens the card on a phone.
3. The DM's memo: the party's numbers, then each evening — goal, scenes with minutes, checks with
   difficulties and what follows a failure, people, fights with the foes' armour and hit points,
   clues with boxes. The handouts one a page.
4. The way in: the book's title page and every hero's page.
5. A journey: the choice, the count, the kept choice, the print call, nothing chosen, and a sheet
   that fits one A4 page in print media.

## Boundaries

No printing of the book's spreads themselves; no PDF made by the app. No merge, no deployment.
