# The offline table: the program's report (Stages 1200–1290)

The owner's word of 2026-11-29: «Цель проекта меняется. Убираем все элементы, которые относятся
онлайн режиму. Оставляем только оффлайн возможность игры.» Plan `docs/OFFLINE_TABLE_PLAN.md`,
ADR 0076 (accepted). Every stage in its own pull request; the owner's words in
`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`.

## Кратко по-русски

Продукт стал столом без сети. Мастер ведёт игру по книге на iPad или ноутбуке, телевизор показывает
то, что он выводит, кубики катятся по телевизору или только у мастера, у игроков на телефонах —
карточка героя с кубиками, полученная по QR-коду. Ничего не нужно, кроме устройств в одной комнате.
53 кампании — 53 книги. Сервер, аккаунты, онлайн-игра, мастерская и ИИ удалены. Есть приложения LTW
Мастер и LTW Игрок и веб-версия для любого экрана. Осталось: ваш вечер за столом, выпуск в магазины и хостинг — на ваших аккаунтах.

## Stages

| Stage | What                                                                                                                                                                                 | PR          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| 1200  | The plan, the ADR, the demo for the DM and the player; the owner's corrections (Astra's dice, the book's own header and footer, painted dice, the player's screen, icons for skills) | #115        |
| 1210  | The frame: `apps/table`, `@ltw/dice`, `@ltw/sound`, `.ltwbook` packs, the library on the device, the state file, offline after the first open                                        | #116        |
| 1220  | Every library book a pack (53), every spread walked                                                                                                                                  | #117        |
| 1230  | LTW DM's external screen shows the book's TV                                                                                                                                         | #118        |
| 1240  | Fair dice tested, limits, the table's roll on the TV                                                                                                                                 | #119        |
| 1250  | Fights: initiative, turns, hit points, the board on the TV (175 fights)                                                                                                              | #120        |
| 1260  | The hero's QR code carries the whole sheet (227 heroes)                                                                                                                              | #121        |
| 1270  | The online product removed: server, client, deployment, studio scripts (3,289 files)                                                                                                 | #122        |
| 1280  | LTW DM and LTW Player carry the client; `ltwplayer://` opens a hero                                                                                                                  | #123        |
| —     | The web version on every screen (phones, phones held wide, tablets, laptops, TVs)                                                                                                    | #124        |
| 1290  | Painted dice and icons for every book, every book walked, release builds, the evening guide, this report                                                                             | this branch |

## The product now

- **Client**: `apps/table` (TypeScript, Vite, no framework), served from any static host or from
  the apps; works with the network off. Packs: `pnpm run table:packs`.
- **Apps**: LTW DM (iPad, iPhone) with the TV on an external screen; LTW Player (iPhone, iPad,
  Android). Builds: `docs/OFFLINE_RELEASE.md`.
- **Books**: 53 library campaigns. Ravenford and Hollowmere are not packed: their books open once
  the owner has read them.
- **Invariants** (`ARCHITECTURE_INVARIANTS.md` v1.0): the TV shows only what the DM sends; dice from
  the device's cryptographic source; nothing at the table needs the internet; the device keeps its
  own state; a pack is untrusted input.

## Open

1. The owner's evening at a real table — `docs/OFFLINE_EVENING_RU.md`; its corrections become the
   next work.
2. Signing, TestFlight and Google Play; hosting the web version; switching off the VPS.
3. Reading Ravenford's and Hollowmere's books, which opens their packs.
