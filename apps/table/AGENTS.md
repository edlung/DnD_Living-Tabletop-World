# The table client (`apps/table`): the product since offline Stage 1270

Play at one table with no server, account or network: the master's book, the table on a TV (a second
window, this screen, or a TV of its own) and a hero's sheet on a phone. Plan `docs/OFFLINE_TABLE_PLAN.md`;
ADR 0076 (accepted); work orders `work-orders/OFFLINE_<stage>.md`. TypeScript modules rendering template
strings, no framework; the dice and sound are `@ltw/dice` and `@ltw/sound`.

**What is drawn lives in `src/grimoire/`** (the Master's Book, the only page since 2026-12-23, ADR 0120):
read `src/grimoire/AGENTS.md` first for anything on a screen. **What the table knows lives beside it**: rules,
state, the relay, packs, printing. Start with `src/grimoire/main.ts` (routes `#dm-<book>`, `#tv-<book>`,
`#player-<book>[-<hero>]`, `#hero-<code>`, `#print-<book>`, `#check`, `/display`, else the shelf; the
address is read by `src/routes.ts`), then only the part the task needs:

| Folder / file    | Role                                                                                                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/grimoire/`  | Every screen: `door/` the way in, `master/` the book, `tv/` and `world/` the table, `player/` the phone                                                                                                                                                        |
| `src/packs/`     | `format.ts` the pack file, `paths.ts` picture paths, `library.ts` starters and added books, `device.ts` IndexedDB, `shelf.ts` shelf entries, `state-file.ts` saving and reading back the table's state, `keep-books.ts` a book kept for play without a network |
| `src/dm/`        | What the book knows and does: the fight, the journal, checks, gifts, notes, the search, the tray, and the slips these parts draw (`fight-slip.ts`, `hand-ui.ts`, `journal-ui.ts` …)                                                                            |
| `src/fight/`     | The SRD's rules of a fight as pure, tested functions                                                                                                                                                                                                           |
| `src/player/`    | The hero's card without its face (`card.ts` `mountPlayer(…, face)`), classes, spells, the throw (`throw.ts`, `dice3d/`)                                                                                                                                        |
| `src/link.ts`    | Book → TV messages inside one browser (window messages and a broadcast channel) and to the native shells                                                                                                                                                       |
| `src/remote/`    | The phones and a far TV over the relay (ADR 0077, `apps/relay`)                                                                                                                                                                                                |
| `src/studio/`    | Heroes painted and written for one player (ADR 0126, `apps/studio`): the link, the kept sheets, the words                                                                                                                                                      |
| `src/print/`     | The sheets of paper (ADR 0087), dressed by `src/grimoire/styles/paper.css`                                                                                                                                                                                     |
| `src/offline.ts` | Registers the service worker the build writes (`scripts/table-packs/offline-worker.ts`)                                                                                                                                                                        |

The stages below tell where each part of that knowledge came from. Where they speak of a page, it is
`src/grimoire/` that draws it now; the first interface and its styles left in ADR 0120.

Book packs are made by `scripts/table-packs/build.ts` (`pnpm run table:packs`): the starter book
into `public/packs/` (git-ignored), every book as `packs-out/<id>.ltwbook`. Every word in a book is
the campaign's own; the client writes none. Text from a pack is data: render it through `h`
(escaped) or `esc`, never `raw`. State on the device uses `store` (`html.ts`, prefix
`ltw-table:`), which the state file carries.

Checks: `tsc -p apps/table` (part of `pnpm run typecheck`), unit tests beside the modules
(`src/packs/*.test.ts`), journeys `tests/table/` (`pnpm run test:table` after `table:packs` and
`table:build`). Keep the TV free of the DM's text, difficulties, secrets and hit points.

Offline Stages 1300–1330 added: `party.ts` (party size and the table's level, `atTable`), `levels.ts`
(SRD level tables), `keep.ts` (keeping the state, the save reminder), `packs/families.ts` (the library's filter) and
`packs/keep-books.ts` (keeping a book offline in a browser). `pnpm run table:library` builds the client with every book; `table:build` with the starter
only (the journeys use it).

Offline Stage 1340 (ADR 0078) worked the fight through: `src/fight/` holds the SRD rules as pure,
tested functions (`conditions.ts`, `rules.ts`: attack outcome, advantage, cover, reach, movement,
concentration, death saves); `src/dm/fight-state.ts` (+ `fight-summary.ts`) the fight's state and
log; `fight-store.ts` where a fight is kept and what the TV gets; `fight.ts` the presses,
`fight-sheet.ts` + `fight-slip.ts` the started fight as one sheet across the book, `fight-ui.ts` the
step the DM is at, `fight-drag.ts` the board's pointer, `fight-heard.ts` players' attacks and heroes'
statuses from the relay. The card keeps death saves (`player/death.ts`) and sends the hero's status
(`remote/status.ts`).

Offline Stage 1350 (ADR 0079) made the hero's card comfortable at the table: `player/hero-state.ts`
(the kept state and its pure SRD arithmetic: damage, healing, temporary hit points, Hit Point Dice,
both rests, feature uses), `player/features.ts` (the class features of Fighter, Rogue, Cleric and
Wizard at a level), `player/card-parts.ts` (their markup and the paper sheet over the card),
`player/card-comfort.ts` (their presses); the card's link state lives in `player/card.ts`. The DM's
book shows the phones heard on the TV's miniature (`dm/phones.ts`; `remote/relay.ts` reports the
room's link). Journeys `tests/table/comfort.spec.ts`.

Offline Stage 1360 (ADR 0080) added the purse and found things (`player/purse.ts`), conditions on
the card and what they do to its rolls (`player/ailments.ts`), their markup and presses
(`player/card-belongings.ts`, `card-belongings-press.ts`), the call for a pause (`sendPause` in
`remote/relay.ts`, the notice in `dm/phones.ts`) and awake screens (`awake.ts`). Journeys `tests/table/belongings.spec.ts`.

Offline Stage 1370 (ADR 0081): search in the DM's book (`dm/find.ts` the index and ranking,
`dm/find-ui.ts` the slip) and notes in the margins (`dm/margin.ts`); journeys
`tests/table/find.spec.ts`.

Offline Stage 1380 (ADR 0082): the evening's log written by the book (`dm/journal.ts`), its slip,
«в прошлый раз» and the book's hooks (`dm/journal-ui.ts`), the pace on a scene (`dm/pace.ts`);
fights and notes write to it (`fight-store.ts`, `fight.ts`, `margin.ts`).
journeys `tests/table/journal.spec.ts`.

Offline Stage 1390 (ADR 0083): the night page, the large type and the table's sound
(`dm/room.ts`); the synthesized soundscapes of ADR 0059 in `ambience/` (`kinds.ts`, `schedule.ts`,
`soundscapes.ts`, `player.ts`, tested through `fake-audio.ts`); journeys
`tests/table/room.spec.ts`.

Offline Stage 1400 (ADR 0084): the DM's conditions on heroes go from the fight to the players'
phones — the book's side `dm/tell-cards.ts` (called from `fight-store.ts` `save`), the card's
`remote/conditions.ts` and `listenCards` in `remote/relay.ts`, kept as `fromDm` beside the player's
marks (`player/ailments.ts`); journey `tests/table/dm-conditions.spec.ts`.

Offline Stage 1410 (ADR 0085): the SRD subclass of each class from the 3rd level (Champion, Thief,
Life Domain, Evoker) in `player/subclass.ts` — its features (joined in `features.ts`), the class
line with the subclass for the card, the DM's hero page and the TV, a Champion's critical range
(the card's throw note and the DM's fight via the heard d20 face), the edges on initiative,
Athletics and death saves, Disciple of Life on Healing Word; journey `tests/table/subclass.spec.ts`.

Offline Stage 1420 (ADR 0086): the path through the evenings on the contents page —
`dm/path.ts` (rows from the ribbon, the DM's marks and the log; `played:<id>`, `found:<id>`),
`dm/path-ui.ts` (the list, «сыгран», «Стол нашёл», the presses); journey
`tests/table/path.spec.ts`.

Offline Stage 1430 (ADR 0087): printing to paper — `#print-<book>` mounts
`print/print.ts` (the choice bar, kept as `print:<id>`), `print/hero-sheet.ts` (a hero an A4 page
with boxes and the QR code), `print/dm-memo.ts` (the DM's memo, the handouts); styles `print.css`
(`@page` A4, the bar screen-only, the sheets zoomed down on small screens); journey
`tests/table/print.spec.ts`.

Offline Stage 1440 (ADR 0088): the evening holds when something is missing. A book the device cannot
reach says why (`routes.ts` `failure`, `packs/library.ts` `BookAway`), the shelf marks books that
were not kept (`grimoire/door/shelf.ts`), and a shipped book the DM opens with a network is kept
(`grimoire/keep.ts` `keepOpenedBook`). The DM keeps the hit points of a hero whose phone says
nothing (`dm/fight-state.ts` `keepHeroHp`, `keptHere`, `phoneSilent`; from fight to fight in
`dm/fight-store.ts`, `herohp:<book>`). A drawing of the page keeps every scroll where it was (`grimoire/view.ts` `patch`). The table's book keeps a copy of
each hero's state from the phone: `remote/kept.ts` (the shape, the check of every field, the
newer-wins rule), `dm/hero-copies.ts` (`herocopy:<book>:<hero>`, the hero's page line, «Забыть
копию»), `player/card-keep.ts` (the card's sending and taking back, the foot's line, the note on
Safari on an iPhone or iPad; `heroat:<book>:<hero>` is when the player last changed the hero), `remote/missed.ts` (when a word that did not arrive goes again; the hero's path asks it too). Journeys
`tests/table/holds.spec.ts`, `tests/table/hero-copy.spec.ts`.

Offline Stage 1450: the age a campaign is written for (`audience`, «12+») is in the pack and the
shelf entry; the shelf shows it on the cover and narrows by the youngest player's age
(`packs/families.ts` `ageOf`, `suitsAge`; the choices in `grimoire/door/shelf.ts`); the title page says it.

Offline Stage 1460 (ADR 0089): the DM's mistakes are taken back. `dm/fight-store.ts` keeps the
steps of a fight (`remember` before each change of the DM's, `undo`); `dm/fight-mend.ts` holds the
pure rules — a step back that keeps what the phones said (`stepBack`), an initiative typed
(`setInitiative`), a hero joining again (`heroJoins`); `dm/fight-keys.ts` what a number typed on the
keypad means. The shelf asks before a book is removed or a state file loaded (`peekState`).
Journeys `tests/table/mend.spec.ts`.

Offline Stage 1470 (ADR 0090): spells. `player/spells.ts` is the client's spell book — cantrips
and circles 1–3 of the Cleric and the Wizard (2024 rules), each with what it rolls or asks —
`spellsOf` (a hero's book spells and its class's set by level; none for a hero whose book gave
none), `spellDice`; `player/card-spells.ts` draws «Заклинания» by circle with each circle's slots; journey `tests/table/spells.spec.ts`.

Offline Stage 1480: a way in for a first table. `dm/rules-words.ts` holds the
table's words on the rules and «Как вести игру» (drawn by `grimoire/master/school.ts`, found by the search); `player/card-help.ts` is «Как играть», a sheet opened from a chip on the card. Both are
the client's own words. Journey `tests/table/how-to-play.spec.ts`.

Offline Stage 1490 (ADR 0091): the DM names a hero and leads the level. `hero-names.ts` keeps a
given name (`heroname:<book>:<hero>`, the same key in the book and on a phone) and puts it in a
link; `dm/hero-name-ui.ts` is the slip on the hero's page; `party.ts` `atTable` applies the names
(`bookName` keeps the book's own). `dm/tell-table.ts` sends the level and the names to the cards
(`remote/table.ts`, relay `table`); `player/card-table.ts` makes the card follow and show the
level as the DM's. Journey `tests/table/hero-name.spec.ts`.

Offline Stage 1500 (ADR 0092): a TV on another device. `dm/tv-remote.ts` is the DM's switch in the
TV's menu, its slip with the screen's address, and the sending while on (`link.ts` `sendFar`);
`remote/screen.ts` says what leaves — a fight without its log or numbers — and reads every field
anew on the far screen; the TV route with a room listens (`remote/relay.ts` `listenScreen`,
`link.ts` `fromFar`). Journey `tests/table/far-tv.spec.ts`.

Offline Stages 1510–1520: a fight stands on the scene the book's words name
(`scripts/table-packs/fight-scene.ts`), and the book shows what its pack already said — the turns
beside the main road (`dm/forks.ts`: `routes`' refusal, defeat, discovery, decision) and an
evening's own facts (`dm/evening-extras.ts`: length, level by the book with the press that raises
the table, puzzle, gains, rest, every way of a check with its call). The words are the campaign's;
the client adds labels. Journey `tests/table/book-knows.spec.ts`.

Offline Stage 1530 (ADR 0093): an evening is at the table. `dm/journal.ts` logs a scene or a note
only while an evening goes on; «Начать вечер» or the table's first act (the TV, a roll on the
table, a fight) begins one, «Закончить вечер» or six hours end it, an evening that was a try is
taken out (`dropEvening`). `dm/journal-ui.ts` draws «Вечер не начат» in the pace line's place and
owns the slip; a new line written outside `bindJournal` goes through `write` and follows the rule
by its kind (`begins` overrides). Tests `dm/evening.test.ts`.

Offline Stage 1540 (ADR 0094): keeping the table. `keep-file.ts` saves the state to a file from the
shelf and from the book (the page an evening closes on, `grimoire/master/closing.ts`);
`packs/state-copies.ts` keeps the device's own copies (IndexedDB `ltw-table-copies`, the newest
five: before an evening, before a state file is loaded, before a copy is brought back) and
`grimoire/door/drawer.ts` lists them; `dm/place.ts` keeps the open page and the ribbon by the
spread's key (`pagekey:<book>`, `ribbonkey:<book>`) beside the number; `offline.ts` tells the book
and the shelf when a newer version took the page's place (`onUpdated`). The book's pages
(`.page-body`) take the keyboard's focus so that a long page scrolls by keys. Journey
`tests/table/keeping.spec.ts`.

Offline Stage 1550 (ADR 0095): the book's word to the cards. One relay route (`tell`) carries small
messages of a named kind, for one hero or for all: `remote/tell.ts` reads the envelope on a card,
and each kind has its own reader of the body. The first kind is the fight's turn — `remote/turn.ts`
(`turnOf` on the book's side, `readTurn` and `wordFor` on the card's), sent by `dm/tell-turn.ts`
from `fight-store.ts` `save`; `player/card-tell.ts` draws the line under the card's header («Ваш
ход!», «Вы следующий», «Ходит …») and hums the phone. A new word for the cards is a new kind here,
not a new route. Journey `tests/table/turn.spec.ts`.

Offline Stage 1560: the card's head and order. `.player-head` (the header, the jumps of
`player/card-jumps.ts`, the turn's line) stays in view; the long column goes attacks, features,
spells, `.panel.checks` (the abilities and saving throws), skills, rest, belongings; on a phone the
portrait is a banner. A new part of the card gets a class on its panel and, if a turn needs it, a
jump in `card-jumps.ts`. Journey `tests/table/card-head.spec.ts`.

Offline Stage 1570 (ADR 0096): the DM hands a player a thing and asks a phone for a roll — the
kinds `gift` and `ask` of the book's word. `remote/hand.ts` holds their shapes and readers;
`dm/hand-ui.ts` the two slips («Передать» on a hero's page, «Попросить бросок на телефоне» on a
scene's check), reached through `copyAction`; `player/card-hand.ts` takes a gift once by its id
(the purse's own functions, «От мастера» in `fromdm:<book>:<hero>`) and turns an ask into a press
of the card's own roll button. No rule's number goes this way. Journey `tests/table/hand.spec.ts`.

Offline Stage 1580: `dm/fight-area.ts` is the fight's «По области» — the mode `area`, its slip,
its presses (`areaPress`, called first in `fight.ts` `fightAction`) and the pure `burst`, which
applies the fight's own `damage` to each marked figure, a saved one by half. «Объявить отдых»
(`dm/hand-ui.ts` `restSlip`) sends the word `rest` to every card and makes whole the heroes the DM
keeps by hand (`fight-store.ts` `restByDm`); it works without the relay too. Journey
`tests/table/area-rest.spec.ts`.

Offline Stage 1590 (ADR 0097): handing the heroes out. A card's status says its device
(`player/device.ts`, `remote/status.ts`); `dm/phones.ts` counts the devices heard for a hero
(`seatOf`), draws the Heroes page's line (`seatLine`) and tells two phones on one hero the word
`twice`. `my-heroes.ts` keeps the heroes a device opened (`myheroes`) and draws «Мои герои» on the
shelf; `grimoire/main.ts` remembers a hero when its card opens. Journey `tests/table/seats.spec.ts`.

Offline Stage 1600 (ADR 0098): a book's groups of players. A group is a campaign id — the book's
own for the first, `<book>.<n>` for a later one — and `groups.ts` is the one place that reads it
(`bookOf`, `groupOf`, `inGroup`); `openBook` opens the pack and hands back `campaign.id` as the
group's name, so every key, the TV's state, the room and the envelopes differ by themselves. Write
`campaign.id` wherever the table keeps or sends something and `bookOf(campaign.id)` only where the
pack itself is meant. `grimoire/door/groups.ts` draws a book's groups on its title page; a hero's
code address takes the group as its fourth part (`dm/atlas.ts` `heroLink`, `routes.ts`). Journey
`tests/table/groups.spec.ts`.

Offline Stage 1610 (ADR 0099): the table is told of its evenings. `dm/told.ts` makes a card of
words from the journal — «В прошлый раз», «Итог вечера», «Конец истории» — only from what the table
saw (scenes, fights, time, dice thrown; never the DM's notes, the fallen or a roll's number); it is
a `TvView` of kind `told` that carries its words, drawn by `tv/views.ts` and read anew on a far
screen by `remote/screen.ts`. The buttons are ordinary `castButton`s in the journal's slip
(`dm/journal-ui.ts`) and on an evening's last page (`grimoire/master/closing.ts`). `print/chronicle.ts` prints the
same words as «Хроника». Anything new that goes to the table from the journal goes through
`told.ts`. Journey `tests/table/told.spec.ts`.

Offline Stage 1620 (ADR 0100): the floor. A card, the shelf and the TV open in Safari 15.4 and
Chromium 94; the DM's book is led on a current browser. Write styles as before — `color-mix()`,
container units, `dvh`: the build (`scripts/table-floor/css-floor.ts`) writes what the floor reads
and keeps yours inside `@supports`. A colour you mix with `transparent` needs a twin: set the
custom property to a written colour in a stylesheet, or set `--<name>-rgb` beside it from the page
(`data.ts` `dress` does so for `--accent`). In scripts: no lookbehind in a regular expression (it
blanks the whole page on iOS before 16.4), no class static block, and a browser call newer than the
floor only behind a check with another way (`player/inflate.ts`, `remote/relay.ts` `within`).
`pnpm run table:floor` checks the built client; `tests/table/floor.spec.ts` plays an old browser.

Offline Stage 1630 (ADR 0101): who plays. `atTable` gives `campaign.heroes` — the party at the
table — and `campaign.roster` — every hero of the book. The party is the DM's pick (`who:<book>`,
`party.ts` `chosenParty`, pressed at the gathering, `grimoire/master/gather.ts`) or the book's
offer for the number (`defaultParty`; for three, two men and a woman by `who.ts`). A hero's gender
comes from `campaigns/<book>/assets/table-editions/heroes.json` through the pack. Fights follow
the number of players, never their names. There is no table of two.

Offline Stages 1631–1650 (ADRs 0102–0104): the game inside the books is the pack builder's count.
A hero's sheet comes from the build named beside the editions (`apps/table/src/builds/builds.ts`);
every evening has a level (`level-plan.ts`); every fight of every party size is counted for its
heroes and level (`fight/balance.ts`, the pack builder imports it), which gives the foes their armour class, attack bonus, hit
points, dice and the leader's moves, and the fight its `gauge`. The client shows them
(`dm/fight-gauge.ts`, `dm/evening-extras.ts` `levelUp`) and, since Stage 1760, counts a fight
again with the same code only when the DM gave a hero another class (`fight-recount.ts`). A journey that needs a foe's hit points reads them from the page.

Offline Stage 1632 (ADR 0105): a class beyond the four. Each has its file under
`player/classes/` — the class's features and its subclass's for levels 1 to 20, with names for a
book without arms (`sheet.plain`) where the rules' own are not the book's tone — and is wired into
`features.ts` `featuresAt`, `subclass.ts` `SUBCLASSES` and, for a second attack, `levels.ts`
`attacksAt`. Its builds, hit die and saving throws are the pack builder's
(`builds/builds.ts`, `builds/table.ts`, `builds/classes.ts`). All eight
are written (Stages 1632–1639): Barbarian, Monk, Paladin, Ranger, Bard, Druid, Sorcerer, Warlock.
A class that casts has its spells and its set by level in `player/spells-more.ts`; what a class
adds to the sheet's own sums is in the sums — a Bard's Jack of All Trades in `sheet.ts`, a Druid's
Potent Spellcasting and a Warlock's Agonizing Blast in `spells.ts` `spellDice`, a Draconic
Sorcerer's hit points in `levels.ts` `draconicHp`, a Warlock's slots back after a Short Rest in
`hero-state.ts` `endShortRest`.

Offline Stage 1660 (ADR 0106): the evening's diary, `diary/`. Every device writes down the pages
opened, the presses (by the words on the control), the failures and its link to the phones under
its own key `ltw-diary` — never the table's `ltw-table:` prefix, so the state file and the copies
do not carry it. Never write what was typed or a hero's code (`log.ts` `placeWords`,
`pressWords`). A new kind of moment worth a look later is one `note(kind, words)`.

Offline Stage 1670 (ADR 0106): «Проверка устройства», `#check`, `check/`. A probe tries the thing
the table uses rather than trusting the browser's name, says what it means at the table in a line,
and names the screens it matters for (`dm`, `tv`, `player`); `verdict.ts` judges the screens. A
new thing the table comes to rely on gets its probe here.

Offline Stage 1680 (ADR 0107): the builds live in `builds/` (the pack's builder imports them), and
`hero-class.ts` lays a build the DM chose over the pack's sheet. A view of the DM's device that
shows a hero takes it through `atTable` (or `classed`), never `campaign.heroes` as the pack wrote it.

Playtest fixes of 2026-12-09 (ADR 0111, `reports/PLAYTEST_FIXES_2026-12-09.md`). The phone:
`player/card-last.ts` closes the card's throw by itself and keeps its last roll as a line in the
head; `dm/tell-hurt.ts` and `dm/fight-hurts.ts` send the fight's damage to a phone's hero as the
word `hurt`, `player/card-hurt.ts` asks the player to take it; `player/card-pause.ts` and
`dm/phones.ts` say a pause was seen only after the DM's «Понятно» (the word `paused`). The fight:
`dm/fight-owed.ts` holds a turn while rolled or heard damage waits for its target;
`dm/fight-attacks.ts` gives the book the weapons of a hero no phone speaks for. The scene:
`dm/back.ts` keeps the story's place; `dm/heard-roll.ts` says a player's roll with the asked difficulty.
A book's rule on death saves: `Campaign.noDeathSaves` from the
pack (`rules.deathSaves: false` in `book.json`), read by `player/death.ts`, `dm/fight-gentle.ts`,
`dm/rules-words.ts`, `player/card-help.ts` and `print/hero-sheet.ts` — a new place that shows death
saves asks the campaign first. Journeys `tests/table/playtest-*.spec.ts`.

The playtest's second part (ADR 0112, `reports/PLAYTEST_FIXES_B_2026-12-09.md`). The fight:
`dm/fight-summary.ts` counts what came off each side; the slip lists opponents first and says
whose damage is given. The evening: `dm/evening-close.ts` ends it with one press (the word
`evening` to the phones) — show the TV card before `endEvening`, and write a closing line with
`begins: false`; `dm/told.ts` builds both cards from the journal's `bright` marks (`clue:`,
`end:`, a moment's text); `dm/outcome.ts` marks consequences, `dm/reward.ts` and `rewardSlip`
hand a reward to the table. The TV: `handout-pages.ts` cuts a handout into pages by rows and `castView`
(`dm/call.ts`) turns them; the TV sets a page that still runs over a little smaller;
`shortName` names figures. The card: the `leave`
sheet asks before another hero. A closed throw leaves the page deaf for half a second
(`player/throw.ts`). The shelf and the book search by stems (`stem.ts`); `length.ts` writes a
book's length; `dm/limits.ts` and `dm/scene-clues.ts` show a book's lists and clues;
A page with more below it says so (`grimoire/view.ts` `markMore`). `castButton` takes a fourth
argument, what it shows, for a screen reader. Journeys `tests/table/playtest-b-*.spec.ts`.

A hero's own path (ADR 0114, 2026-12-14): `growth/`. A book's words are `Campaign.growth` (from
`campaigns/<book>/assets/table-editions/growth.json` through the pack); what a table has played of
them is the rows `growth:<book>` in the store. `rows.ts` has the rules without a screen — which
step is open, what a step back takes off, which of two records is newer — `words.ts` every word
both screens say, `view.ts` the markup they share. The card's panel is `player/card-growth.ts`;
the DM's side is `dm/growth-page.ts` (a hero's spread), `growth-scene.ts` (the prompts on a scene,
the evening's opening and ending), `growth-slip.ts` (the slip to write in) and `growth-book.ts`
(the presses, what the phones say). `remote/growth.ts` carries the rows both ways over the relay's
own routes. A part that a record can change is drawn inside `data-growth-part` and redrawn alone.
The DM's texts (`beginning`, `threads`, `deedAt`, `skillAt`, `at`) are never drawn on the card, and
nothing of the system goes to the TV. A hero's pacts are with the heroes at the table only.

The card stays under a press (2026-12-21): a line that shows or hides in the card's head
(`.player-head`: the turn's line, the last roll) goes through `player/card-steady.ts` `steadyHead`,
which scrolls the page by what the card moved in the same task, so nothing shifts under a finger —
a press that was down when the book's turn word came used to be lost. On a wide card (960 px and
more) the side column is pinned under the head and still follows it. Journey
`tests/table/turn.spec.ts`.
