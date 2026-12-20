# Offline Stage 1260 — the player's screen: completion report

Work order `work-orders/OFFLINE_1260.md`. Branch `claude/offline-1260-player`, stacked on
`claude/offline-1250-fight`.

## Кратко по-русски

Герой приходит к игроку по QR-коду, и код несёт весь лист героя: телефону не нужны ни сеть, ни
книга. Мастер на странице «Герои» нажимает на код — он раскрывается на весь экран, игрок наводит
камеру, и у него открывается карточка с кубиками. Если книга есть и на телефоне, карточка берёт из
неё портрет, нарисованные кубики и иконки навыков; если нет — только слова и числа героя. Испорченный
код честно говорит, что не читается. Я открыл всех 227 героев всех 53 книг по имени и по коду —
ни одной ошибки; самый длинный код распознаётся системным детектором QR в крупном виде.

## Checks

| Check                                                    | Result                                                                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/player/hero-code.test.ts`                           | 3 pass: the builder's code read back, a card without the book, broken and tampered codes refused                                            |
| `scripts/table-packs/books.test.ts`                      | Every hero of every book has a code of at most 2,000 characters                                                                             |
| Every hero in the built app (390 px)                     | 227 heroes × by name and by code = 454 cards: name, 6 abilities, 18 skills, no broken picture, no sideways scroll, no page error            |
| QR read by macOS's detector (CIDetector)                 | Typical code (954 characters) at 140 px; the longest (1,788) at the large view (659 px); not at 200 px on a 1× screen, hence the large view |
| `tests/table/hero-code.spec.ts` (Chromium, iPad WebKit)  | Pass: the code on the Heroes page and its large view, a phone without the book, a damaged code                                              |
| `pnpm run test:table`                                    | 25 pass, 1 skipped by design                                                                                                                |
| Format, typecheck, lint of the changed parts, unit tests | Pass                                                                                                                                        |

**Adversarial pass.** A code is untrusted input: its JSON is checked field by field (ids,
colours, lengths, every number of the sheet within bounds) before the card uses it; the card prints
its words through escaping; a code longer than the limits, not deflate, or not ours is refused with
a reason. A code carries no picture and nothing of the DM's text.

**Not verified.** A real phone's camera reading the code (the system detector stood in for it);
LTW Player opening a code (Stage 1280).
