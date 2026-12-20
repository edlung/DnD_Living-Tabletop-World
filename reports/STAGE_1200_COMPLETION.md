# Stage 1200 completion — the offline table: the plan and the demo

Work order `work-orders/STAGE_1200.md`; program `docs/OFFLINE_TABLE_PLAN.md`; ADR 0076 (proposed);
2026-11-29. Status: **done; HARD STOP for the owner's look at the demo and his answers to the
plan's questions (§11).** Branch `claude/brave-lovelace-m57zme` from `main` `9a452395`.

**On whose word.** «Цель проекта меняется. Убираем все элементы, которые относятся онлайн режиму.
Оставляем только оффлайн возможность игры. … (Тебе нужно продумать как будет устроена книга) …
Сделай демо для мастера и игрока.» (2026-11-29, `reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`).

## What was made

- **The demo**, the owner's private page: https://claude.ai/artifact/8hfpRZCumUTbfokPJY2CcE
  (version 3). The start; the DM's book of two campaigns in their own styles (`marrow-crown`, dark
  fantasy, 8 evenings; `lighthouse`, family, 12 evenings) — every part of the plan's §2 with the
  campaigns' own text; the TV (a second window, the TV in the DM's tab, the corner preview) with
  every view of §3 and the DM's public dice; the player's card of every hero of both campaigns with
  dice. What each screen holds: `docs/design/offline-table/README.md`; sixteen states in
  `docs/design/offline-table/screens/`.
- **The plan** `docs/OFFLINE_TABLE_PLAN.md`: the product after the change, the DM's book designed
  part by part (the owner asked for it), the TV, the dice, the player's screen, what goes (measured:
  the server 750 files and 118,918 lines, the client 750 files and 116,377 lines, 49 migrations,
  the deployment), what stays, the architecture, the invariants, Stages 1200–1290, seven questions.
- **ADR 0076**, proposed: the decision, what it supersedes, which invariants are kept for the
  table (5, 8, 14, 19, 20) and which retire with the server and the AI.
- **In the repository**: `docs/design/offline-table/` — the demo's sources (TypeScript, its own
  Vite config and tsconfig), `tools/build_data.py` (data and pictures cut from the repository into
  the git-ignored `generated/`), `tools/artifact_page.py` (the published page), the README and the
  screenshots; the owner's record; the work order; this report; entries in `AGENTS.md`,
  `docs/PROJECT_WORKFLOW.md`, `docs/AI_CONTEXT_MAP.md` and the ADR index; an ESLint block for the
  demo's folder (`eslint.config.js`, `ltw/offline-table-demo`) and its `generated/` in `.gitignore`.

No product code, contract, package or migration changed. The demo imports the product's dice
engine (`apps/web/src/dice/engine/engine.ts`) and its sound (`apps/web/src/dice/audio.ts`)
unchanged. No provider was called; no text or picture was generated.

## The session's decisions in this stage (S)

1. **Two campaigns** for the demo: `marrow-crown` (the richest pictures: 44, six battle maps, a
   world map, miniatures; it had a book set in Stage 1010) and `lighthouse` (the most different
   style), so the owner sees one book in two bindings and one card in two dresses.
2. **The TV is a second screen of the DM's device**, never a networked device; messages stay in the
   device (a window message to the opened TV window, a broadcast channel between tabs).
3. **Players' phones are not connected**: the hero arrives by QR code; rolls stay on the phone.
4. **The TV shows names but never numbers**: a portrait carries the person's name; a fight shows a
   hurt or fallen foe, not hit points; a call to roll names the skill, not the difficulty.
5. **Build beside, then remove** (plan §10) and the other recommendations of §11 — each the
   owner's to overrule.

## Checks

| Check                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Result                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Browser walk (Playwright, Chromium) of the published build: the start; the DM's book — title, contents, an evening, a scene, a person's card, the dice from the text, the public roll, the call to roll, starting a fight, turns, hit points, dragging a figure, the world, people, heroes, clues, a handout, the reference, the title card, the cover, the TV in the tab, the corner preview; the second campaign; the player's picker, card and rolls | Passes; 38 screenshots looked at                                                                              |
| The TV as a second window following the book (cast, portrait, map, handout, fight, roll, call, cover)                                                                                                                                                                                                                                                                                                                                                   | Passes                                                                                                        |
| Widths: 1440×900, 1024×768 (tablet), 390×844 (phone, the DM's book and the player's card)                                                                                                                                                                                                                                                                                                                                                               | Laid out; no horizontal scroll on the phone                                                                   |
| Requests to any other host during the walk                                                                                                                                                                                                                                                                                                                                                                                                              | None (fonts inlined; data and pictures beside the page)                                                       |
| The demo's type check `tsc -p docs/design/offline-table`; ESLint on `docs/design/offline-table`                                                                                                                                                                                                                                                                                                                                                         | Pass                                                                                                          |
| `pnpm run format:check`, `pnpm run typecheck`, `pnpm run context-budget` (3,016 files, none over the target)                                                                                                                                                                                                                                                                                                                                            | Pass                                                                                                          |
| `pnpm run lint` (five parts)                                                                                                                                                                                                                                                                                                                                                                                                                            | Pass, all five parts (run before the last two fixes in the demo's folder, which ESLint passed again)          |
| Unit, integration and browser journeys of the product                                                                                                                                                                                                                                                                                                                                                                                                   | Not run: no product code changed (the database-bound suites need PostgreSQL, which this stage does not touch) |

Not verified, and why: the page inside the owner's signed-in browser (the session cannot sign in;
the Artifact host may refuse `window.open`, which the page answers with "the TV in this tab"); a
broadcast channel between two claude.ai tabs; Safari, Firefox and iPadOS; a real TV over HDMI or
AirPlay; a phone scanning the QR code (it opens the owner's private page, so the phone must be
signed in as the owner; otherwise the player picks the hero); sound on real speakers.

## Adversarial pass

| Attack                                                         | Result                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The DM's text reaching the TV                                  | Every TV view read in `src/tv/views.ts`: pictures, a place's or person's name, a handout's text (meant for the players), the order of a fight, the skill of a call. No left-page text, difficulty, secret or hit point. Holds.                                                                              |
| Another page driving the TV                                    | Window messages are taken only from this page's origin; the broadcast channel is same-origin by construction. Holds.                                                                                                                                                                                        |
| One message arriving twice (the opened window and the channel) | **Found**: a public roll was thrown twice on the TV. **Fixed**: each state and roll is taken once (`src/link.ts`).                                                                                                                                                                                          |
| A die's value decided by the animation                         | Values come from `crypto.getRandomValues` with rejection sampling (no modulo bias, `src/roll.ts`); the engine relabels faces to land on them. Holds.                                                                                                                                                        |
| Markup injected from campaign text                             | Every value is escaped by the template helper; the DM's text is escaped before speech, difficulty, dice and name marks are added. Holds.                                                                                                                                                                    |
| Storage refused (a private window, a preview)                  | Every read and write is wrapped; the page works from memory. Holds.                                                                                                                                                                                                                                         |
| Hidden panels                                                  | **Found**: the corner preview, the call band and the menus stayed displayed when hidden (author `display` over the `hidden` attribute) and covered the page turns. **Fixed** in `styles/base.css`.                                                                                                          |
| The binding and paper on the published page                    | **Found**: `url()` inside the campaign's custom properties resolved against the stylesheet's folder (404 on a static server; the development server's fallback had hidden it). **Fixed**: absolute addresses (`src/data.ts`). The walk now flags any picture answered with something that is not a picture. |
| Character set of the stylesheet when the host gives none       | **Found** on a static server: list marks garbled. **Fixed**: the page declares UTF-8 (the Artifact host also does).                                                                                                                                                                                         |
| The miniature TV in the book's header                          | **Found**: an inline element cannot hold container units; the miniature drew the TV at full size. **Fixed**.                                                                                                                                                                                                |
| Opening a second book while the TV still shows the first       | **Found**: the TV kept the other book's picture while the book's miniature said "cover". **Fixed**: opening a book turns the TV to its cover (`src/dm/book.ts`).                                                                                                                                            |
| A key pressed in the book reaching a TV that is not shown      | **Found**: «F» in the book would have sent the hidden corner preview full screen, and the preview took the focus when it first appeared. **Fixed** (`src/tv/screen.ts`).                                                                                                                                    |

## Known limits of the demo (none carried into the product)

Listed in the README: template strings instead of React; the demo's own arithmetic for heroes and
fights; state in the browser; messages between windows of one browser; the QR code opens the page;
a scene's picture guessed from the first place its text names; long pages scroll. Also: a 22×5
battle map is a strip on the TV; the dice on the TV are the engine's size (about a tenth of the
screen's height) — Stage 1240 may want them larger; on a phone the DM's tray takes a third of the
screen; a long handout is set in two columns and the longest may still be cut.

## What the owner has to do

Open the page; try the DM's book with the TV in a second window (or "Телевизор в этой вкладке");
open the player's card on a phone; answer the plan's §11 (the DM's device, players' rolls on the
TV, the workshop and AI, which books ship, the VPS, the order of the stages, corrections to the
demo); then open Stage 1210 or ask for changes. The page has no picture on its gallery card; one can
be set from its Share menu.

## Later the same day: the player's throw as Astra made it

**On whose word.** «Мне нравится как модель Astra сделала бросок кубика. Сделай для экрана игрока
такой же.», then the link to commit `f285e9b5` («там есть демо новое»).

- **What changed.** The player's screen throws as Astra's Lighthouse sheet does (`apps/web/offline/rolls.js`
  and `dice.css` in `f285e9b5`; the dice `docs/design/lighthouse-shelf/dice-3d/` of `f3c05a2e`):
  the card under a veil, the hero and the roll at the top, each die tumbling across its own stretch
  of table in an orthographic view with its painted faces, gilt edges and a ground shadow, the
  total and its sum rising at the foot when every die is still, «Закрыть» or Esc. Carried into
  `docs/design/offline-table/src/player/throw.ts`, `src/player/dice3d/` (faces, view, the 2D
  fallback, the stage) and `src/styles/throw.css`, with Astra's two face pictures. The DM's and the
  TV's dice are unchanged.
- **Changed in carrying (S).** Every die of the card is thrown, not only Astra's d6 and d20: the d4
  (numbers at the corners), d8, d10, d12 and the percentile pair land by the product's one label
  swap (`apps/web/src/dice/engine/landing.ts`), since Astra's rotation by a symmetry fits only a
  d6 and a d20. The Lighthouse keeps Astra's lapis and emerald; the Crown of Others' Bones tints
  the same enamel marrow-red and smoked bone, as each book keeps its own style. A dark pool under
  the total keeps it readable over a light card; the product's knocks play with each bounce.
- **Checks.** The demo's type check and ESLint; a browser capture at 390×844 and 1440×900 of an
  ability check, a spell's d4, an attack with advantage (two d20, the one not counted dimmed), a
  d8 of damage and the free d100, d12, d10, d20 and d6 — each die at rest shows its value on top
  (looked at in the screenshots; `screens/player-roll*.webp`), the sum is right, nothing logged an
  error, «Закрыть» returns the card, no horizontal scroll; the walk of every screen run again.
- **Published** as version 4 of the same page.
- **To know before merging.** Astra's line (`f3c05a2e`, `f285e9b5`) is not in `main` and also
  writes `docs/design/offline-table/README.md`; merging both lines will conflict on that file.
  Which demo keeps that folder is the owner's choice.

## Later the same day: the DM's and the TV's dice as Astra's

**On whose word.** «Я заметил разницу, Astra сделала это плавнее», then «Да, обнови».

- **What changed.** The DM's book and the TV throw with the player's throw (`src/dice-stage.ts`
  over `src/player/throw.ts`) in place of the product's full-screen engine; a denser veil for the
  light page and the TV's picture; room under the total. Measured in Chromium: about 118 frames a
  second in a throw, no 0.6 s freeze on the first one.
- **Published** as a new private page, https://claude.ai/artifact/Uw9UDiSFZbdgq87J8vb1Hg (the QR
  codes point at it): the earlier page could not be read or updated from this account.

## Later the same day: the header and the tray become the book's

**On whose word.** «Header и Footer занимает много места. Сделай их элементами книги.»

- **What changed.** No bar above or below the book: the campaign's title and where the story is
  are the pages' running heads (with «‹ Полка»); the contents is the first bookmark; «К ленте» is
  the ribbon's copper end over the top edge; the dice tray, the sound and the TV's miniature sit in
  a felt tray in the binding's lower margin; «Читать / Стол» on a narrow screen is in the folio. The
  TV's menu now closes on a press outside it or Esc (it stayed open over the page before).
- **Measured.** Text area of the left page: 642 → 711 px at 1440×900, 430 → 539 px at 766×799.
  Contents, ribbon, sound, TV menu, page switch, a roll and the roll log checked at 1440, 766 and
  390; no horizontal scroll, no console errors; the fight and the player's card unchanged.

## Later the same day: painted dice and the player's screen

**On whose word.** «кубики в футере сделай красивыми сгенерированными», then «проработай экран
игрока. навыки должны быть тоже с иконками».

- **Pictures.** 62 by Codex CLI in each campaign's own style (the house-style text and reference
  pictures of its book set): seven dice per campaign with blank faces (the Lighthouse in Astra's
  lapis and emerald, the Crown in marrow-red stone and smoked bone; numerals printed in code) and
  24 icons per campaign for the six abilities and eighteen skills. None failed; none redrawn.
  Originals and prompts: `~/Documents/living-tabletop-world-art/offline-table-dice-2026-11-29/`
  and `offline-table-skills-2026-11-29/`; the demo keeps 120–128 px webp in `src/art/` (576 KB).
- **The player's screen.** The portrait no longer fills the first screen; from 960 px the card is
  two columns (portrait and numbers, then attacks, spells, skills, things); every ability and skill
  has its icon; owned skills are tinted and say so (to a screen reader as well); the thumb's dice
  are the campaign's painted dice. The DM's tray uses the same dice.
- **Checked** at 1440, 766 and 390 for both campaigns: rolls, the TV menu, no horizontal scroll, no
  console errors; type check, ESLint and Prettier pass.
