# 0110. A scene as a script

- Status: **Accepted** 2026-12-06 by the owner's «Сценарий по шагам» and «Сначала образец»
  (`reviews/OWNER_SCENE_SCRIPT_2026-12-06.json`). The step kinds and their words are the session's
  and stay the owner's to overrule after he reads the sample.
- Amends: the scene spread of the offline table (`apps/table/src/dm/story.ts`), which showed a
  scene's `text` as one block.
- Context: a DM reading an evening could not tell where a person's description is read, what they
  say, when a talk starts or when the scene is over: all of it stood mixed in one paragraph.

## Decision

1. **A page and an evening's opening may carry `steps`** (`apps/table/src/data.ts`, `Step`), kept
   in the campaign's source scene and carried into `book.json` beside the old `text`. A page with
   steps shows them; a page without shows `text` as before, so the library keeps working while
   books are rewritten one by one.
2. **Step kinds**: `do` (a direction), `enter` (a person comes in: `look` read aloud, `voice`, the
   first `line`, optional `topics` and `keep`), `talk` (the same without the entrance), `clue` (a
   clue read aloud from its own `appearance` with its meaning, and the mark of the find; or a
   handout with its cast button), `roll`, `end` (when the scene is over, a `bridge` read aloud,
   a button to the next page). Every step may say `when` it is played. A person without a card is
   named by `name` alone; a voice not written in the step is taken from the person's card.
3. **The order is the play's order.** The scene's read-aloud is step 1; the steps follow numbered.
   With an opening script the evening's ending is shown as read-aloud.
4. **Words point at the table, not at the screen's sides**: no «справа» in steps, because on a
   narrow screen the table's cards are on the page «Стол».
5. **Sample first**: evening one of `lighthouse`. The other books get steps only after the
   owner's word on the sample. His word (same day): the format fits; the whole lighthouse next,
   then the other books in batches, each batch its own pull request.
6. **At the table** (his four picks of the same day): a step's number is a button that marks it
   played; marks are kept with the table under `steps-played:<campaign id>` by page; a played
   step folds to its heading; once any is played the first unplayed step is drawn as the one the
   table is on, and the page opens scrolled to it. A step with `optional` (set by
   `scripts/campaign-text/steps.py` from a `when` that begins «Если…») is marked «по ситуации» and
   drawn with a dashed rule. A person step whose person has a card ends with «Спросили о другом»:
   what the card says they want, know, will not do and when to reveal.
7. **Writing steps**: `scripts/campaign-text/steps.py <series>/<slug> <steps.json>` puts scripts
   into the source and the book with their checks and refreshes the digests.

## Consequences

- The text audit (`scripts/campaign-text/audit.py`) does not read `steps` yet; that is to be added
  before the library is rewritten.
- `text` stays the source of search and of the older readers until every book has steps.
