# Offline Stage 1750 — the phones' diaries gathered: completion report

Authority: `reviews/OWNER_TABLE_COMFORT_2026-12-03.json` (item 5), work order
`work-orders/OFFLINE_1750.md`, ADR 0106 (§7). Branch `claude/offline-1750-phone-diaries` on
`claude/offline-1740-autosave`.

## What changed

- **In the journal's slip** (`dm/diaries-ui.ts`): «Собрать дневники с телефонов» sends every card
  the word `diary` with a one-time code, then counts for three minutes who sent theirs («Прислали:
  1 из 4 (Финн)»), also while the slip is closed and opened again; «Сохранить дневники в файл»
  saves `дневники-<day>.json` (kind `ltw-table-diaries`) with the book's own diary and the phones'.
- **On the card** (`player/card-hand.ts`, `card-tell.ts`): a notice says what the diary holds and
  that typed words are not in it; only «Отправить» sends it (`remote/diary-share.ts`), sealed with
  the code and the hero's key and put in the server's store of tables, which cannot read it.

## Checks

- Format, lint, types; the full validation on the stack's top.
- A unit test of the ask's reading (`remote/diary-share.test.ts`).
- New journey `tests/table/phone-diaries.spec.ts` (both browsers): Финн's open phone is asked,
  its player sends, the book counts 1 of 4 and saves the file with the book's and Финн's diary.
  `hand` and `journal` pass beside it.

## Limits

- The phones' diaries stay on the server, sealed, until the store drops them (180 days).
- Not merged, not deployed.
