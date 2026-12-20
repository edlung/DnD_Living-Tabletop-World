# 0086. The path through the evenings

- Status: **Accepted** 2026-12-02 by the owner's «выполняй 1-3» (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`);
  every detail below is the session's (S) and stays the owner's to overrule.
- Follows: ADR 0074 §1.5 (the path of the online DM book), in the offline book of ADR 0076.

## Decision

1. **On the contents page.** The list of evenings is the path: each with a hint — «Лента здесь»
   (or «Открыт последним» without a ribbon), «сыгран», «Дальше по книге» (the first unplayed after
   where the table is) — how many of its own clues the table found, and the days the log saw its
   scenes. Above it: how many evenings are played and which is next; «Порядок — подсказка, не
   замок». Every evening opens as before.
2. **The marks are the DM's**: «сыгран» (beside each evening on the contents page, and at the
   evening's end beside «Заложить ленту») and «Стол нашёл» on a clue. They live on the device with
   the book (`played:<id>`, `found:<id>`), so the state file carries them; the log writes them.
   Nothing is marked by itself: opening a page to prepare is not playing it.
3. **No guessing where a clue leads.** ADR 0074 §1.5 had an «open» hint for a chapter a found clue
   points to; the library's clues record where they lie, not where they lead, so the book shows
   the found clues per evening instead (ADR 0074 §1.6: a gap is not invented).

## Consequences

- With the path, the bottom row of bookmarks under 900 px keeps the book's five tools as icons
  (their names stay for screen readers) and hides all names under 760 px; a 766 px window had
  «Оглавление» cut and «Ночь» over «Справочник».
- The clues' method word (`inspect`) is said in Russian on the clues page.
