# The offline table: the plan (Stages 1200–1290)

Owner request 2026-11-29, typed in a working session (record
`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`):

> Цель проекта меняется. Убираем все элементы, которые относятся онлайн режиму. Оставляем только
> оффлайн возможность игры. Из чего будет проект состоять:
>
> 1. Книга мастера. В книге будет содержаться вся кампания со всем сценарием, описаниями,
>    диалогами, подсказками как действовать мастеру. (Тебе нужно продумать как будет устроена
>    книга). Интерфейс построен на книге.
> 2. Подключение к телевизору - возможность мастеру выводить изображение сцены, карты мира, бой,
>    портрет NPC или другого важного события на телевизор в полном экране для атмосферы, в то время
>    как он читает со своей книги.
> 3. Броски кубиков - для мастера и для все на экран телевизора. Броски для всех - 3D кубики
>    катятся по приглушенному изображению экрана телевизора.
> 4. Экран игрока - Красивая тематическая, согласно кампании карточка персонажа и броски 3D
>    кубиков с приглушенным освещением заднего фона.
>
> Сделай демо для мастера и игрока.

**Authorized: Stages 1200–1260.** Stage 1200 (this plan, ADR 0076 proposed, the demo) ended with
the owner's look; on 2026-11-29 he wrote «Приступай к интеграции в проект» and answered §11 (below):
the local client is built beside the online product in Stages 1210–1260, each in its own pull
request, back to back. Removing the online product (1270) and everything after wait for his word;
merging and deployment stay his. The stages' documents are named `OFFLINE_<stage>` (work orders
and reports), since another program's Stages 1150–1210 already use `STAGE_1200` and `STAGE_1210`.

## Кратко по-русски

- **Продукт становится локальным.** Нет сервера, аккаунтов, входа, живой сессии, чата, голоса,
  ИИ за столом и развёртывания на VPS. Всё работает на устройствах за столом без интернета.
- **Книга мастера** (§2) — вся кампания как книга в переплёте и бумаге своей кампании: в начале
  титул и оглавление, затем вечера (открытие вечера, сцены, финал), в конце части, к которым
  тянется рука во время игры: Мир, Люди, Герои, Бои, Улики и раздатки, Справочник. Слева — что
  мастер читает (рамка «Прочтите вслух», реплики цветом, сложности, кубики в тексте), справа —
  стол: картинка для телевизора, люди сцены, проверка, бой, улики. Закладки, лента «где
  остановились», лоток кубиков внизу каждой страницы, маленький телевизор в углу.
- **Телевизор** (§3) — второй экран того же устройства мастера: кабель HDMI, AirPlay с iPad,
  трансляция. Показывает только то, что мастер вывел: заставку, заголовок вечера, сцену, портрет,
  находку, карту мира («вы здесь» без остальных подписей), раздатку почерком, бой с фигурами и
  очерёдностью, вызов к броску. Никогда — текст книги, сложности и хиты.
- **Кубики** (§4) — мастер бросает «себе» (костяные кубики поверх книги) или «на стол» (на
  телевизоре, поверх приглушённой картинки). Значения даёт криптографический генератор
  устройства, 3D-бросок продукта ложится на них.
- **Экран игрока** (§5) — карточка героя в стиле кампании на телефоне игрока: портрет, КД, хиты,
  характеристики, спасброски, навыки, атаки, заклинания, снаряжение, «Кто ты»; касание
  характеристики, навыка или атаки — бросок: фон гаснет, катятся обсидиановые кубики. Герой
  приходит из книги мастера по QR-коду.
- **Порядок** (§10): сначала новое локальное приложение рядом со старым, затем удаление онлайна
  одним этапом, когда новое покрывает все четыре части. Вопросы к вам — в конце (§11).

## 1. The product after the change

One table, one room, no internet. Three kinds of device, none of which needs another to be online:

| Device                                  | What it is                                         | Holds                                               |
| --------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| The DM's tablet or laptop               | The DM's book (§2), the dice tray, the TV's remote | Every book installed, the DM's place, notes, fights |
| The TV (a second screen of that device) | The table's picture (§3), the public dice          | Nothing: it shows what the DM's device draws        |
| Each player's phone (optional)          | The hero's card and dice (§5)                      | That one hero, its hit points and spent slots       |

A table without phones plays with paper sheets and real dice; a table without a TV plays from the
book alone. Each part works without the others.

## 2. The DM's book

The owner asked for the book's design. It builds on what he accepted for the online product (ADR
0074: the story on the left, the picture and "how we play this" on the right; ADR 0075: parts behind
bookmarks, the ribbon, the dice at the foot of the page, every book in its own campaign's style)
and drops what belonged to the online table (slips from players, seats, the meeting's presence).

### 2.1 Principles

1. **One campaign, one book**, bound in that campaign's materials: binding, paper, part icons,
   ribbon, dice tray, accent and lettering (`apps/web/public/book-materials/<id>/`, the campaign
   themes). Nothing of one book's set is used in another's.
2. **The spread has two jobs.** The left page is what the DM reads, to themselves and aloud. The
   right page is the table: what the players will see and what the DM does next — the picture for
   the TV, the people in the scene, the roll, the fight, the clue, the handout. The left page never
   reaches the TV.
3. **The story in the order it is played, the rest where a hand reaches for it.** The front matter,
   then the evenings in order, then the parts used during play.
4. **Every word is the campaign's.** The book shows the campaign's text as its source wrote it
   (`fixtures/campaign-library/<id>/book.json` and the table edition); interface words are the
   book's own. A gap in the source shows as a gap, as ADR 0074 §1.6 says.

### 2.2 Anatomy

| Part (bookmark) | Spreads                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Начало          | **Title page**: title, world, the premise, players, level, length, tone; four steps "before the first evening"; what the game has and what it will not have (the brief's include and exclude, said aloud at the first evening); the cover with "На ТВ". **Contents**: the evenings with place, scenes and hours; the other parts with their page numbers; how to read a page.                                                                                                                                |
| История         | For every evening: **the opening** (its number, title, the evening's goal, the opening to read aloud, whose moment it is; the picture of the evening's place with the title card for the TV and the map; the scenes with minutes; the evening's people, fight, clues, handouts; "what the DM needs to know": the evening's own rules, folded). **A spread per scene** (below). **The ending** (the finale, what follows from what, "if it went differently", the small detour, closing the evening).         |
| Мир             | The world map with every place pinned (pins only in the book), "the map on the TV", the world's opening to read aloud, each place with its picture and description, each to the TV.                                                                                                                                                                                                                                                                                                                          |
| Люди            | A card per person: portrait, how they look, what everyone knows, what they want, how they speak, what they know, what they will not do, their secret (marked, never to the TV), when it comes out; portrait to the TV.                                                                                                                                                                                                                                                                                       |
| Герои           | The ready heroes: portrait, class and level, armour class, hit points, speed, initiative, passive perception, abilities, who they are; a QR code that hands the hero to a player's phone; "present on the TV".                                                                                                                                                                                                                                                                                               |
| Бои             | A spread per fight: how it starts and how to run it (trigger, goal, the peaceful way, tactics), each foe's block with attack and damage rolls in one press; the battle map with the figures (dragged by finger), "start the fight" (initiative for all), the order, the foes' hit points, the round and the turn, "the fight on the TV". Since Stage 1340 (ADR 0078) the started fight is one sheet across the book with attacks against armour class, conditions, joining creatures, the log and a summary. |
| Улики           | Every clue: what is seen, what it means, how it is found, what if it is not; every handout with its text and "На ТВ".                                                                                                                                                                                                                                                                                                                                                                                        |
| Справочник      | Rumours with their truth and a random pick; people and places at hand for improvising; the rules at hand (a check, advantage, a turn in a fight, zero hit points).                                                                                                                                                                                                                                                                                                                                           |

**A scene's spread** (the heart of the book):

- left: "Сцена 2 из 4 · 40 мин", the title, the **read-aloud box**, **how to run the scene** (the
  DM's text with lines in «…» set as speech, difficulties as dark chips, dice written in the text
  as buttons that roll them, the names of the scene's people as links to their cards), **what the
  heroes can do** (the choices);
- right: **the picture** of the place where the scene is (the first place the scene names, else the
  evening's) with "На ТВ"; **who is in the scene** (faces, a card on a press, the portrait to the
  TV); **the check** (the skill and its difficulty, the line, "call the table to roll" on the TV
  without the difficulty, "roll for myself"), **if it fails** (the fail-forward); **the fight**
  ("start the fight", "the fight's page"); **the clues here**; **the handout** with "На ТВ".

### 2.3 Around every page

- **Bookmarks** on the fore-edge in the campaign's icons; the open part pulled out.
- **The ribbon**: "lay the ribbon" at the end of an evening; the book opens there next time and
  offers "to the ribbon" from anywhere.
- **Turning**: the corner arrows, the keys, a swipe; the contents; links that open a card over the
  right page without losing the place.
- **The dice tray** at the foot of every page (§4) and **the TV's miniature** in the corner (§3).
- **On a phone** the spread becomes one page with "Читать / Стол"; bookmarks run along the bottom.

### 2.4 Later, not in the demo

Search in the book; notes in the margin; the evening's log (what was shown, rolled and fought,
written by itself); the pace from the scenes' minutes; large type and a night page; the path
through the evenings from ADR 0074 §3 (played, reachable and why); print to paper. Each is the
session's proposal for a stage (§10), not decided.

## 3. The TV

1. **A second screen of the DM's device**, never a device of its own on a network: a laptop with
   HDMI (the browser opens the TV window on the other screen where it knows the screens, the
   Window Management API; elsewhere the DM drags it there), an iPad with an adapter or AirPlay to
   an Apple TV (LTW DM shows the TV on the external screen, as `apps/ios/LTWShell/.../TV.swift`
   does today), a cast of the window to a Chromecast. Messages between the book and the TV stay
   inside the device (a window message, a broadcast channel; the iPad shell's bridge).
2. **What it shows** — only what the DM sends: the campaign's cover, an evening's title card, a
   place, a person's portrait (name shown), a found thing, the world map (only where the party is
   is named), a handout in handwriting on paper, a fight (the battle map, the figures, the order,
   whose turn, a hurt or fallen foe without numbers), a call to roll over the picture (the skill,
   never the difficulty), a dark screen.
3. **Atmosphere**: pictures fill the screen and drift slowly; one fades into the next; the
   pointer hides; the screen stays awake. Sound at the TV is a later question (the product's
   atmosphere, ADR 0059, is online today).
4. **The DM always knows what the table sees**: a live miniature in the book's corner, a mark when
   a TV window answers, "the TV in this tab" for a single screen, and a corner preview of what the
   table would see when no TV window is open.

## 4. The dice

1. **The DM's tray**: dice gathered with a press each, a modifier, advantage or disadvantage, the
   last ten rolls; rolls written in the book's text and a foe's attack and damage in one press.
2. **"Себе"** — ivory dice fall over the dimmed book, seen by the DM alone. **"На стол"** — the same
   throw on the TV, over its dimmed picture, the total large enough to read from the sofa.
3. **Fair by construction**: every value comes from the device's cryptographic random source; the
   3D throw (the product's engine, `apps/web/src/dice/engine/`) is simulated and then lands on that
   value. The animation never decides a number. Reduced motion shows the result without the throw.
4. **Sound**: the product's synthesized knocks, one per bounce; a switch on every screen.

## 5. The player's screen

1. **The hero's card in the campaign's style**: the portrait large, name and class, armour class,
   hit points (− and + on the phone), speed, initiative; the six abilities with checks and saving
   throws; attacks with their art, "attack" and "damage"; spells with slots to spend and a long
   rest; every skill; the hero's things with their pictures; "who you are" from the campaign.
2. **Everything rolls with a press**: the card dims and obsidian dice with gold numerals fall
   across it; advantage or disadvantage for the next d20; a natural 20 and a natural 1 marked.
3. **The hero arrives by QR code** from the DM's book, offline: in the product the code carries the
   hero's sheet to LTW Player (the demo's code opens the demo's page instead). Or the player picks
   from the campaign's heroes.
4. **No connection to the DM's device.** Hit points, slots and notes stay on the phone.

## 6. What goes (the online product)

Measured in code on 2026-11-29 (`main` 9a452395): the server `apps/server` (750 files, 118,918
lines) with its 49 migrations, PostgreSQL and the deployment `deploy/` (Compose, Caddy, backups,
the VPS runbook, local mode ADR 0061); in the client `apps/web` (750 files, 116,377 lines) sign-in
and accounts, the hub and the shelf of accounts, live sessions and presence, invitations and guests,
chat, the table's voice, cheers, pause asks, client error reports, the paired table display, the
workshop and its AI co-author, image spending; at runtime the AI gateway (`packages/ai`), AI
authoring, NPC intelligence and the context engine; the browser journeys and integration tests that
need the server. ADR 0061's "local mode" goes with them: it is the same server on a laptop.

## 7. What stays and is reused

- **Every book**: the 53 library campaigns and the two built-in adventures (55 books) — `book.json`, the
  table editions (heroes, creatures, fights, the world map's pins), the pictures, the battle maps,
  the book and table materials, the themes and fonts.
- **The dice**: the engine and its sound (`apps/web/src/dice/engine/`, `apps/web/src/dice/audio.ts`).
- **Rules and fights**: the deterministic rules (`packages/rules`) for the heroes' numbers and the
  combat package where a fight needs it; the item and spell catalogues and their art.
- **The native shells**: LTW DM's external screen and LTW Player's QR scanner, fed locally.
- **The content pipeline** (`scripts/`: library, books, pictures with Codex CLI, campaign writing):
  the studio's tool that makes books, run before release, never at the table.

## 8. Architecture after the change

1. **One local client**, `apps/table` (new): the DM's book, the TV, the player's card; grown from
   the demo's own code (TypeScript modules and Vite, no React: the demo the owner accepted is the
   look and the behaviour, and its 3,800 lines are kept rather than rewritten) and the product's
   parts — the dice's physics, faces and sound move into a shared package `packages/dice`; built for the browser (installable, working offline after the first open)
   and bundled into LTW DM and LTW Player.
2. **Books as packs**: a book's JSON and its pictures, installed with the app or added once from a
   file or a download before the game. (S) The app ships with one starter book; the rest are packs.
3. **State on the device**: the place in each book, the ribbon, notes, fights, the heroes' hit
   points — browser storage on the device, with export and import as a file. No server, no
   account, no analytics, no network at the table.
4. **The TV inside the device** (§3.1).

## 9. Architecture invariants after the change

ADR 0076 proposes how `ARCHITECTURE_INVARIANTS.md` reads for a product with no server and no AI:

- **Kept, restated for the table**: no knowledge leakage (the TV shows only what the DM sends, never
  the DM's text, a difficulty, a secret or a hit point; a player's phone holds only its own hero);
  deterministic rules stay deterministic and dice are fair by construction (§4.3); full data stays
  reachable (every book's text is in the book); player agency; visual state is not world state.
- **Retired with the server and the AI**: the World Engine as the only writer of canonical state,
  AI as proposer, the AI mutation pipeline and provenance, providers behind interfaces, the modular
  monolith. They stay in the history of ADRs 0001–0075.

The change is a protected contract; it takes effect with the owner's acceptance of ADR 0076.

## 10. Stages

Each in its own branch and pull request, stacked, with the usual checks and a report. Proposed;
only 1200 is authorized.

| Stage | What                                                                                                                                                                                                                                                     |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1200  | This plan, ADR 0076 (proposed), the demo for the DM and the player (`docs/design/offline-table/`). **Hard stop.**                                                                                                                                        |
| 1210  | `apps/table`: the local client's frame — book packs, the shelf of installed books, state on the device with export and import, working offline; the build, the checks and CI for it beside the online product.                                           |
| 1220  | The DM's book on the frame: every part of §2, the ribbon, links, the tray's place, the phone layout; all 55 books open and every spread looked at in two styles.                                                                                         |
| 1230  | The TV: the second window and screen placement, the views of §3, the miniature and the corner preview; LTW DM's external screen fed by the book.                                                                                                         |
| 1240  | The dice: the tray, "себе" and "на стол", sizes for the TV, sound, reduced motion; the fairness tests.                                                                                                                                                   |
| 1250  | The fight at the table: initiative, foes' hit points, the board with figures, the TV's fight.                                                                                                                                                            |
| 1260  | The player's screen: the card for every campaign's heroes, rolls, hit points and slots on the phone; the hero by QR carrying its sheet; LTW Player offline.                                                                                              |
| 1270  | Removing the online product (§6) in one stage: the server, database, deployment, sign-in, live play, chat, voice, the workshop and AI; documents, invariants, AGENTS files and CI rewritten for the local product. The VPS is the owner's to switch off. |
| 1280  | The native apps as offline shells with the bundled client; builds for TestFlight and Play on the owner's accounts.                                                                                                                                       |
| 1290  | Closing: every book in the new reader, the report, the owner's evening at a real table.                                                                                                                                                                  |

(S) **Build beside, then remove.** The new client grows next to the online product (1210–1260) and
the online parts go in one stage (1270) once the four parts work, so the product is never half
broken. The owner can ask for the removal first; the cost is a product that cannot be played until 1260.

## 11. Questions for the owner

**Answered 2026-11-29** (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `integration`): 1 — the iPad
with LTW DM first, a laptop's browser as well; 3 — the workshop and AI leave the product, the
pipeline stays the studio's tool; 4 — all 55 books as packs, one starter book in the app; 6 —
build beside, then remove, Stages 1210–1260 now. Not asked, the recommendations stand: 2 — players
roll on their phones; 5 — the VPS is the owner's, after 1280; 7 — the demo's corrections made the
same day (Astra's throw everywhere, the book without bars, painted dice and skill icons, the
player's card).

1. **The DM's device.** (S) Recommended: the iPad with LTW DM first (the TV over an adapter or
   AirPlay), any laptop's browser as well. Or the laptop first.
2. **Players' rolls on the TV.** (S) Recommended: not in this program — a phone and the TV would
   need a connection (the home Wi-Fi), which brings back a server. Players roll on their phones and
   say the number, as at a table with real dice.
3. **The workshop and AI.** (S) Recommended: removed from the product; the campaign pipeline stays
   as the studio's tool. Or keep a writer's workshop as a separate offline tool later.
4. **Which books ship.** (S) Recommended: all 55 as packs, one starter book in the app.
5. **The VPS, its accounts and the campaigns played online.** Switch it off after 1280; export
   what is there first if wanted. The owner's call and the owner's act.
6. **The order** of §10 (build beside, then remove), or remove first.
7. **The demo**: what to change before Stage 1210 starts.

## 12. Boundaries

No paid provider calls. No text written by a model: the books show the campaigns' own words. No
product code, contract or package changes in Stage 1200; the demo imports the product's dice
engine and sound without changing them. Nothing is merged, deployed or switched off by the session.
