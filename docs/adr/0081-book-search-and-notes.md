# 0081. Search in the DM's book, notes in the margins

- Status: **Accepted** 2026-12-01 by the owner's choice (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`);
  every detail below is the session's (S) and stays the owner's to overrule.
- Amends: docs/OFFLINE_TABLE_PLAN.md §2.4 (search and notes leave «later»).

## Decision

1. **The search is the book's own.** An index of every scene, evening and ending, person, place,
   hero, fight, clue, handout and note, built when the slip opens (a book is small; nothing kept);
   each entry knows the spread it opens. A result opens through the book's existing presses: a
   spread, a person's card, a clue's place. «Поиск» among the bookmarks and «/» open it; the last
   query is kept while the book is open.
2. **Ranking** without a dictionary: a title that starts with the query, a word of a title that
   does, a title that holds it, the text that holds it; then the book's order. Case, «ё» and spaces
   are folded. At most 40 results, said so.
3. **Notes: one a spread**, keyed by what the spread is (`scene:2:3`, `fight:<key>`), so a book that
   grows keeps them in place. Written on a slip, shown at the top of the left page in the DM's
   hand. Kept with the book's state on the device and in the state file; never on the TV or a phone.

## Consequences

- The reference's rules text and the read-aloud of the world's opening are not searched.
