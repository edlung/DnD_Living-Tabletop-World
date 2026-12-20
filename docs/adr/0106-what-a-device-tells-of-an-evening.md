# 0106. What a device tells of an evening: the diary, and the check of a device

- Status: **Accepted** 2026-12-03 by the owner's «Делай 1 и 2»
  (`reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json`). Every detail below is the session's and
  stays the owner's to overrule.
- Context: the table is a static page with no server of its own (ADR 0076). Nothing tells how an
  evening went: which page was slow, what a player pressed twice, which script failed on a TV's own
  browser. The checks run on a laptop's Chromium and WebKit, never on the family's phones and TV.

## Decision

1. **Each device keeps a diary of its own** (offline Stage 1660, `apps/table/src/diary/`): the
   pages opened with the milliseconds they took, the presses by the words on the control, the
   scripts that failed and the files that did not come, the book's link to the phones dropping
   and coming back, a newer version taking the page's place, and notes the DM writes on the shelf.
2. **What is never written**: what was typed into the book or a card, and a hero's code (it is the
   whole sheet) — a code's page is written as «карточка по коду героя». The words on a pressed
   control can hold a hero's or a place's name; the diary stays on the device.
3. **The diary is the device's, not the table's**: its own key `ltw-diary`, outside `ltw-table:`,
   so the state file does not carry it, a copy of the table does not take it, and a press does not
   mark the table changed. The newest 2000 entries are kept, each line at most 160 characters
   (about 250 KB at most). Writes are gathered every three seconds and when the page is hidden.
4. **Nothing leaves the device by itself.** The shelf's «Дневник для разбора» saves it as a file
   (`дневник-<day>-<screen>.json`, kind `ltw-table-diary`, with the browser's own words, the
   screen, the language and the table's build) for the DM to send; it is cleared by two presses.
5. **A page checks a device** (offline Stage 1670, `#check`, `apps/table/src/check/`): it tries
   what the table uses — writing and reading back the page's memory, opening the books' database,
   the space the browser gives, the offline worker, WebGL 2 for the dice, sound, the screen kept
   awake, full screen, the channel to a TV window on the same device, the relay's answer, the new
   styles the DM's book is drawn with — and says each in words with a mark that is also a word
   («да», «с оговоркой», «нет»). The browser's version is held to the floor of ADR 0100.
6. **Three verdicts**: the DM's book, the TV and a player's card each «Годится», «Годится с
   оговорками» or «Не годится», by the probes that screen needs. The check goes to the diary as
   one line, and the page saves the diary to a file, so a phone that never opens the shelf can send
   both. It is reached from the shelf («Проверить это устройство») and from a card's «Как играть».
7. **The phones' diaries gathered** (offline Stage 1750): in the journal's slip the DM asks every
   card for its diary (the `tell` kind `diary`, with a one-time code); a card says what the diary
   holds and sends it only on the player's «Отправить», sealed with the code and the hero's key, to
   the server's store of tables (ADR 0109); the book counts what came for three minutes and saves
   one file (`дневники-<day>.json`, kind `ltw-table-diaries`) with its own diary and the phones'.

## Consequences

- A look after an evening reads facts: what opened slowly, what failed, what was pressed again
  and again, and the DM's own words of where it was hard.
- A phone's diary is on the phone: a player saves it from the shelf of that phone.
- A device whose storage is refused keeps the diary for the open page only.
- The check stands in for trying the table on the family's own TV and phones, which the
  automatic checks cannot reach: a browser that only pretends to have a thing is still caught
  only at the table.
