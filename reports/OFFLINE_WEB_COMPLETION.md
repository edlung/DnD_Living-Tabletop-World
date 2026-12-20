# The offline table's web version on every screen: completion report

Work order `work-orders/OFFLINE_WEB.md`. Branch `claude/offline-web-every-screen`, stacked on
Stage 1280.

## Кратко по-русски

Стол открывается в обычном браузере на любом экране: телефон (в том числе маленький и повёрнутый
боком), планшет, ноутбук, телевизор. На телефоне лоток кубиков мастера сворачивается в одну строку:
кнопка «Кубики» с текущим броском, «Себе», «На стол» и звук, — и книге достаётся почти вдвое больше
места. На телефоне, повёрнутом боком, мастер видит страницу, а игрок — лицо героя, числа и кубики
сразу. Ничего не уезжает за край экрана. Для работы нужен только статический хостинг папки
`apps/table/dist`; где её разместить — решение за вами.

## What changed

- **Short screens count as phones**: the one-page book, the bottom bookmarks without words and the
  reference's single column also apply at `max-height: 500px` (a phone held wide), not only below
  900 px; the two-column parts only from 901 px wide and 501 px tall.
- **The dice tray folds** below 900 px or 500 px tall: «Кубики» (its word is the roll gathered,
  `2к6+1`) opens the dice, the modifier and advantage; «Себе», «На стол» and the sound stay; the
  TV's miniature waits for a screen wider than 480 px.
- **Nothing pushes the page wider**: the book's grids take `minmax(0, 1fr)` (the world's places
  list widened a phone's page by 35 px), a hero's head lets its words shrink, map pins near the right
  edge name their place on the left, inside the map.
- **The desktop bookmarks** are 74 px wide: «Оглавление» and «Справочник» fit their tabs.
- **The player's card**: seven dice share a 320 px width; on a phone held wide the portrait is a
  band showing the face, the advantage switch sits beside the dice.
- **The TV page on a phone** hides the hint that lay over the book's title.
- A journey (`tests/table/phone.spec.ts`) holds no sideways scroll on every screen and part at
  320 × 640, 390 × 844 and 832 × 400, and the tray's fold.

## Checks

| Check                                                                             | Result                                                                                                                                          |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-layout-audit` over 12 screens × 7 sizes (1920 × 1080 to 320 × 640, 832 × 400) | Errors before: overflow at 320 and 390, words outside the tabs, a pin's name cut, the TV hint over the title. After: none, except the two below |
| Screenshots looked at                                                             | The shelf, the book (story, world, fights, heroes, reference), the opened tray, the card, the picker, the TV, at the sizes above                |
| Format, lint, typecheck, context budget, 161 unit tests                           | Pass                                                                                                                                            |
| Table journeys (Chromium, iPad WebKit)                                            | Pass, the new phone journey included                                                                                                            |

**Left as they are, on purpose.** The audit's `touching-cards` for the book's two pages (a spread
is meant to meet at the spine); `icon-off-center` of 4.8 px on the contents tab (the tab's left
part lies under the book's edge by design); warnings for small notes, dashed text buttons and
icon-only bookmarks on phones (their names are their labels). The opened tray on a phone held
wide still covers most of the page while open; it folds back with one press.

**Not verified.** Real phones and a real TV in a browser (Chromium sizes and the iPad WebKit
project were used); a 4K TV at device pixel ratio 1.
