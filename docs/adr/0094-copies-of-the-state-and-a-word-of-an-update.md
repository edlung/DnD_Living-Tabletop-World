# 0094. The device keeps copies of the table's state, the book keeps its place by name, and a page says when it was replaced

- Status: **Accepted** 2026-12-02 by the owner's «Делай 5, 6, 7, 14»
  (`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, finding 14); every detail below is the
  session's (S) and stays the owner's to overrule.
- Amends: the offline plan §8.3 and Stage 1320 (keeping the state: the browser is asked to keep it,
  the DM is reminded on the shelf to save it to a file), ADR 0089 §4 (the shelf asks before a state
  file is loaded).
- Context: the reminder to save stood on the shelf only, and a DM who closes the book from the
  book never saw it. Nothing was kept of the state before a mistake — a wrong file loaded, a fight
  begun anew, an evening erased. The book's open page and ribbon were numbers, which point at
  another spread once the leaves move (another party size, a newer book). A newer version of the
  table took an open page's place silently.

## Decision

1. **The state is saved from the book.** «Сохранить стол» on an evening's ending spread says
   whether the table changed since the last file and when that file was made, and saves; «Вечер
   закончен» offers the same. The shelf's buttons stay.
2. **The device takes copies by itself**: before an evening begins, before a state file takes the
   state's place, before a copy is brought back. The newest five, in IndexedDB database
   `ltw-table-copies`, apart from the state so that a copy never holds copies; a copy equal to the
   newest is not taken. The shelf lists them («Копии стола на этом устройстве») and brings one back
   by two presses, putting the state back as it was — what the table holds now and the copy does
   not is taken away.
3. **A copy is not a file, and says so.** Copies live with the site's data and go when a browser
   clears it; only the state file outlives that. Nothing leaves the device.
4. **The book's place is kept by the spread's key** (`pagekey:<book>`, `ribbonkey:<book>`) beside
   the number, which stays for places kept before and for a spread a book no longer has.
5. **A page says when a newer version took its place** — a notice in the DM's book with «Открыть
   заново» and a line on the shelf; a first visit's own worker is no update. The TV and a player's
   card say nothing: nobody presses a TV, and a card opens anew at its next visit. The worker's
   own way of updating (it claims its pages and drops the older files) does not change.

## Consequences

- A table whose browser data was cleared still needs its file; the copies are gone with the data.
- Until the DM opens the table again after an update, a part the page had not loaded may fail to
  open; the notice names the way out and the state is not at risk.
- A state file made by this version holds the two new keys; an older client ignores them.
