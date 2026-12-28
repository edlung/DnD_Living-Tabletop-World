# The Master's Book (`apps/table/src/grimoire`)

Every screen of the table client since 2026-12-23 (ADR 0120). Owner's words
`reviews/OWNER_GRIMOIRE_2026-12-23.json`, plan `docs/GRIMOIRE_PLAN.md`, prototype
`docs/design/grimoire/`. What is authorized: the last work order `work-orders/GRIMOIRE_*.md`.

- **What is drawn is here, what is known is beside.** Packs, played steps, evenings, fights, heroes, the
  relay and the `TvView` messages live in `../dm`, `../fight`, `../player`, `../remote`, `../link.ts`.
  Put no rule and no kept state here: extend that module. Its words are this book's words: the table
  (not «ТВ»), the chronicle (not «журнал»), a hero's sheet (not «карточка»).
- **Start** with `main.ts` (the routes). `view.ts` lays markup over the page
  and changes only what differs: a list item carries `data-k`, a box somebody else draws into carries
  `data-own`. `kit.ts` holds the small parts, `look.ts` the pictures of a book.
- **`master/`** the book: `book.ts` presses and state, `desk.ts` what is open, `script.ts` a page's steps,
  `names.ts` which words are names in a book, `story.ts` the left page, `card.ts` the right one, `check.ts`, `tools.ts`, `fight-leaf.ts` (over
  `../dm/fight-slip.ts`), `leaves.ts` the bookmarks, `flip.ts` the turning page.
- **`tv/` and `world/`** the table in WebGL 2: `setting.ts` turns a view into pieces, `board.ts` the
  board of a fight and where the eye is over it, `words.ts` what is
  written over it, `world/dice.ts` the glass dice, `world/air.ts` what hangs in the air, `world/pace.ts` shows less on a slow
  device, `tv/flat.ts` the board from above for a TV without WebGL 2. In a fight the eye comes down to
  whoever acts (`eyeAmong`) and goes back over the board (`eyeOver`). The TV gets no difficulty, secret or foe's hit points.
- **The light** (step 11, ADR 0125). `world/world.ts` moves the pieces, `world/stage.ts` draws a moment: `facts.ts` reads a picture's
  flames, base and light, `shaders.ts` lights it, `shade.ts` the lamps' shadows, `mist.ts`, `bursts.ts` (a deed of a fight), `after.ts` the
  glow and the glass. `tv/altar.ts` is the folded altarpiece, `tv/air.ts` a campaign's dusk and mist, `tv/deeds.ts` finds what happened between two
  states of a fight. What is changed there is looked at on a dark book, a pale one (`moon-pearl`, `paper-sea`) and a slow device
  (frames made longer, so that `pace.ts` steps down). On pages the lamp is `styles/light.css`: `--lamp-rgb`, `--fall-s/m/l`; the light lies under the
  words.
- **Nothing goes dark between two states** (the owner, 2026-12-24). `main.ts` reads a page whole, then swaps it for the one on the glass in
  one task: a screen has a function that prepares it and returns the one that draws it. The book drawn from anew (`openAnew`) keeps its pages'
  nodes and its small table (`master/mirror.ts`: one for as long as the book is open). `ready.ts` decodes pictures and letters before a page and
  fetches what the book can show next. A new picture gets `decoding="sync"`; an entrance never begins from an empty glass; a copy of a page takes
  its canvases along (`world/still.ts`). `tests/table/no-blink.spec.ts` looks at every frame; for a new kind of change film it with
  `~/.claude/skills/ui-layout-audit/flicker.mjs`.
- **`player/`** the phone: `field.ts` the board in the hero's turn (ADR 0116); `sheet.ts` is another face over `../player/card.ts` (`mountPlayer(…, face)`).
- **Every campaign has its own dress.** `looks/dresses.ts` names its letters, wax, lamps and air (the letters
  themselves are `looks/faces.ts`; how wide their longest heading is, `--longest` in `styles/faces.css`);
  `dress.ts` puts them on the page as the styles' named colours and materials (`--red`, `--wax`,
  `--a-page`…), so a style names a colour, never writes one. Cloth, paper, ribbon, tray and dice come
  from the pack; the altarpiece, the portrait's frame, the table top, the cover, six things for the
  table and the night's rest are its own pictures in `public/grimoire/books/<id>/`, cut by
  `scripts/grimoire/dress.ts` (it also measures the frames' openings into `looks/holes.json`). «Аббатство
  спящих шипов» wears the gothic dress the styles are written in, with pictures of single moments in
  `looks/thorn-abbey.ts`. Every picture is made by the image model
  (`~/Documents/living-tabletop-world-art/grimoire-dress-all-2026-12-23/`: `books.py` says what each book
  is made of).
- **`door/`** the way in: `shelf.ts` the bookcase, `choose.ts` a book chosen for the people who will sit down (ADR 0128), `blank.ts` a blank book (`#start-new`), `title.ts` a book's title page (`#start-<book>`) with
  its groups (`groups.ts`), `drawer.ts` the housekeeping (`#start-drawer`): saving, copies, the code on
  the server, play without a network, the check of the device, the diary. The case is put together of
  painted parts that repeat without a seam (`scripts/grimoire/door.ts`), never of one stretched picture.
- **Old phones and TVs** (ADR 0100): Chromium 94 and Safari 15.4. `table:floor` checks the build; write
  `transform:`, not `translate:`/`rotate:`/`scale:`, and no `:has()`.
- **Without a network** (ADRs 0118, 0120): the offline worker (`scripts/table-packs/offline-worker.ts`)
  precaches the page, `public/grimoire/art` and the starter book with its dress; another book's dress is
  kept with the book (`keep.ts`) by the list the build writes (`grimoire-files.ts`). A picture every book uses goes to `art/`, a book's own
  to `books/<id>/`: from anywhere else it does not open offline.
- **The native shells** (`window.ltwNative`, `../native.ts`): LTW DM's TV waits at `/display` and is told of the
  book by `master/screens.ts`; LTW Player gets the scanner (`door/mine.ts`) and no master's or TV's
  screens (`door/title.ts`). The site's editions (`door/editions.ts`) show in the site's build only.

Checks: unit tests beside the modules; the journeys in `tests/table/` all drive these screens, with the
presses named in `tests/table/the-book.ts`.

- **The book explains itself** (step 3). `master/gather.ts` «Сбор», what is done before the first word;
  `master/onward.ts` «Дальше», the one way through an evening; `master/casting.ts` a picture pressed
  once more leaves the table; `master/glance.ts` the small table at the foot of a page;
  `master/hints.ts` the former master's notes in the margin, one at a time; `master/notes.ts` the
  master's own; `master/help.ts` «Памятка»; `master/keys.ts` the keys; `tv/cards.ts` the heroes' cards
  (ADR 0117); `player/welcome.ts` the first minute on a phone. A new deed gets a word that says what it
  does, a place in the reminder when it has a mark or a key of its own, and a note in the margin only
  where people stop. Words name what is pressed by its shape («подчёркнутые слова»), never by its
  colour: every book has another.
- **The dice and the last page** (step 4). `master/dice-tray.ts` is the tray over the table's own
  `dm/tray.ts`; the thrown die takes its colour from the die in the tray (`enamel.ts`, `wearDice` in
  `../player/dice3d/faces.ts`). An evening ends on a leaf of the chronicle: `tv/leaf.ts` draws the
  words of `dm/told.ts` with the paintings of the scenes they name (`leaf-scenes.ts`) on the book's own
  bordered sheet (`look.folio()`), `master/closing.ts` is the master's page, and `gather.ts` `beginAt`
  opens the next evening after it. «В прошлый раз» begins no evening (`bindJournal`'s `lastBegins`).
- **The whole book** (step 5). Pages behind the bookmarks: `master/world.ts` «Мир» (the map keyed with
  numbers, a place, what people say by chance, places without a scene), `finds.ts` «Находки»,
  `paths.ts` a hero's path (over `../dm/growth-book.ts`), `about.ts` «О книге» with what will not be in
  the game, `school.ts` for whoever leads for the first time; `turns.ts` what a book writes beside its
  main road (a riddle, «Так и вышло», the other roads); `lists.ts` is pure and tested. A page without a
  bookmark of its own names the one it lies behind (`BEHIND` in `desk.ts`). What the search found is
  opened by `openAt`: a new kind of page is taught to it, or the search leads nowhere. The sheets of
  paper are `../print/`, dressed by `styles/paper.css`.
- **An ornament has room of its own.** The figure at the foot of the fight's left page (`.leaf.figured` in `styles/war-page.css`)
  takes the height its words leave, by the page's grid; nothing measures the words and moves it, for a picture that comes late, a
  fold or a scroll would find it over a press. `tests/table/fight-figure.spec.ts` looks at every turn.
- **The words round a page stay in view** (2026-12-26, `tests/table/words-in-view.spec.ts`). On an open book the foot of a scene
  (`styles/book-narrow.css`) gives the small table its words first and puts the heroes who do not fit under it; whether it does so
  hangs on the width and the number of heroes, never on what lies on the table, or the page would be laid out anew at a press. By candle
  light (`styles/dress.css`) a page has its own inks and its own, lower light: a colour or a light the day is given needs its night. What
  stays pale paper then (a letter, the cards of the turns) keeps the day's inks (`--day-red`).
- **Words round the board are never cut.** The links over it (`.at-war .leaf.r .run`) go on in a second line and the board begins
  under them. What ails the figures lies over the board on slips (`master/board-ails.ts`, `.ails`), along it by a share of its width
  (`--x`), so it ends at the edges with nothing measured. Figures that stand together share one slip, which names them by the number
  they wear or by name; a slip takes a place where nobody stands, weighed on three sizes of board (`BOARDS`, in letters: what
  changes in the slip's look changes there too). Under the hand a figure wears its own (`.token em`, over the head at the foot:
  `standsLow`), and the slips leave it out (`data-of`). A figure has no layer of its own, so the numbers lie over all the figures.
  `tests/table/fight-words.spec.ts`.
- **The frame means one thing**: what stands in it is said aloud (`.aloud`, `.say`). The step the table is
  at has its number ringed. Do not mark anything else with a frame.
- **Before a page is called finished, ask what the pack holds that it does not show.** Step 5 found
  eleven such things in all 55 books by comparing the presses of the two clients and the keys of a pack.
- **The book's sheets lie over a page, they are no page** (2026-12-26). The paper strip among the bookmarks (`master/sheets.ts`, `ui.sheet`)
  lays a sheet of `../dm/master-sheet.ts` over the right page, on a phone over the whole one. What is under it stays laid out
  (`visibility`, never `display`) and keeps its line, tool and step, so putting the sheet away needs no way back. A press beside it
  that asks for something it covers puts it away first; the fight on the left page, a throw and a search go on beside it (`BESIDE`):
  a new press belongs to one or the other. It holds the book's secrets: nothing of it goes into a `TvView` or to a phone. On a narrow page
  a table is a list, and a cell with only a dash (`.nothing`) is left out of it.
- **Where a book cannot know, the master writes** (step 6): `own-words.ts` holds an evening's outcome in
  the master's words and the lighthouse's three postcards. `screens.ts` is every way the table is seen: a second window, a TV of its own, this
  very screen (`here.ts`).
- **A turned device keeps the words, not the page's number** (`master/reading.ts`, 2026-12-26). A scene's pages are laid out for the
  room they have, so page 3 holds other words after a turn, larger letters or a late font. `layAnew` shows the page with the open step's
  sentence and leaves that step open, one the book opened by itself too: a check may be half written on it. Whatever lays pages out anew
  goes through it, never `measure` and `ui.sub` alone. `tests/table/turned-device.spec.ts`.
- **A picture goes to the card decoded, not merely loaded** (`world/textures.ts` `decoded`, 2026-12-26). While Safari's engine decodes a
  picture for the page it refuses it to WebGL and draws nothing of it on a canvas: the altarpiece over the small table stayed black.
  Await `image.decode()` before every upload or `drawImage`, for a picture used before too. `world/textures.test.ts`.
- **Where the game is and what lies open are two things** (`master/table-at.ts`, `whereabouts.ts`, 2026-12-28). The game's step is
  kept with the ribbon (`ribbonstep`): shown, thrown, «Дальше» or «Играть отсюда» move it (`ribbonHere`), leafing does not. Only it has
  the ring (`.st.here`) and the ribbon; the open step (`.st.on`) is the one whose card lies on the right. On another page the head says
  «Играем: шаг 4» with «Вернуться к игре», and under the step stands «Играть отсюда» in place of «Дальше». Before an evening the
  book is only read: «Дальше» leads on and marks nothing, and the page last read is kept (`storystep`). Showing a picture marks nothing
  either: «Дальше» does. The contents, `beginAt` (`gather.ts`) and the chronicle go by the game too: the evening's leaf is drawn from
  the chronicle and shown to the players, and a scene written there by leafing gave away what comes next. A page ahead that lies open
  for three minutes is played (`STAYS_MS` in `book.ts`): a master who presses nothing.
- **The right page holds the open step and nothing else** (`card.ts`, 2026-12-28). What the book says of the whole scene stands open
  under its first step (`opening`) and in one line, «О сцене», under the others (`around`); what the left page says already is not said
  again (`.again` is for a book held one page at a time). Before that four steps in five ran under the page's edge, and up to 71 % of
  the words had stood there on an earlier step. What an open card is for stands under it in a row of its own (`mainSeal`, `.act`), never at
  the end of its scroll. A former master's note stands on the left, where the words leave room (`placeHint`), else in a row of its own on the right, one on a page.
- **Leafing** (`master/leafing.ts`, `lines.ts`, 2026-12-28, `tests/table/leafing.spec.ts`). What is opened begins at its top; what
  the master comes back to (a page leafed back to, a bookmark, the step under a seal's card) lies as he left it: its open step, its
  line, a check half written (`desk.drafts`). A way that brings him back draws with `draw(true)`. Whatever opens a page goes through
  `bindLeafing`, never `ui.index` and `flip` alone. No press throws the book back: a mark only leads on (`afterMark`), and the next step
  is counted from the last one played (`nextItem`), or from the game's own (`tableAt`). The tray of dice (`ui.dice`) is no tool: it lies over any page and changes none.
- **The way on has one place** (`onward.ts`, `fore.css`, 2026-12-28): the row `.fore` at the foot of the left page, whatever step is open, in the
  shape of a ribbon's end. The hands beside it turn leaves and look otherwise. «Найти» stands at the head of every left page, and the
  browser's own «Назад» leads from another bookmark to the page the master came from (`back-way.ts`), only then to the shelf.
- **An evening begins and ends by the master's word** (`evening-press.ts`). Nothing that is shown and no fight begins one: `cast` offers it once, the
  head of a fight has «Вечер не начат: начать», and every page of the story «Начать отсюда» beside the way on. A rehearsal writes no line at
  all (`dm/journal.ts`) and gives back wounds, purses and fights when it ends (`dm/rehearsal.ts`): whatever a new module keeps for a table goes into its `TABLE`. Both ends can be
  taken back («Вернуть вечер», «Это была проба: стереть»), and so can a night («До утра»). A notice with something to press stays its time, a
  plain one gives way to the next (`dm/toast.ts`): they never pile up over the page.
- **What was laid on the table is taken away where it was laid** (`casting.ts`: `castSeal`, `castInk`, `takeBack`). A view taken back is sent with
  `undone`: the TV forgets whoever came with it, and the chronicle its line. After a fight and a rest the table shows what it showed before.
  What the TV remembers (who came, what was found) is kept under `meta:table:<group>` with the number of the picture, so the small table in the
  book and a screen opened anew show the same; an evening that begins or goes on is sent `fresh` and finds nobody standing.
- **A table without phones lacks nothing** (`dm/hero-bag.ts`, `dm/fight-order.ts`): the master types the number on the die and the book adds the
  bonus, coins, things and letters are kept on the hero's page, a hit die is thrown on the page of the rest, one sheet takes every
  initiative. A hero is «without a phone» by `seatOf`, never by the relay alone. No text may take a phone for granted.
- **In a fight nothing moves under the hand** (`fight-leaf.ts` `standing`): the line under the name is always there: how far a figure has gone,
  whose turn it is, or what the last press did (`fightUi.notice`). A typed attack that strikes opens the keys of its damage, and the last of them takes the hit points. A step back opens the last blow again with its number (`ui.struck`). While a fight goes on every page of the story has «К бою».
- **A find is read on the left page** like any other words said aloud (`script.ts`, kind `clue`): a step that looked empty hid its text on the
  right one. The first evening opens with the first look at the world (`campaign.world.opening`), which its own read-aloud goes on from.
- **Read at home, a page keeps nothing back** (`card.ts` `readAlong`): before an evening the answers, letters and meanings of its other steps stand under
  the open one, and the master's note lies open. On an evening the right page holds the open step alone.
- **What came of a check is told as what came** (`dm/check-fate.ts`): «Успех: … Провал: …» in one breath is cut in two, the half that did not come is folded away,
  and a step «Если проверка удалась» is where «Рассказано, дальше» leads (`stepAfter`). A check of the table's own, called over any page, never moves the game.
- **Letters may come after the page** (`ready.ts` `whenLettersCome`, `master/reading.ts`): the pages are laid out anew for them, and until the first press the
  book stays at the words kept for it, which its own opening does not write over. WebKit does not say «loadingdone» for every batch: ask through this function, not the event.
- **A turning leaf is not cut off.** What lies over a page for a moment carries `data-live-over`, and `patch` leaves it alone; a press
  before the leaf is down lays it down and turns the next one, quicker (`flip.ts`).
- **A part of the phone's sheet is brought into view with `bring`** (`../player/card-steady.ts`): `player/phone.ts` opens the
  page it is on. What shows or hides a line in the head goes through `steadyHead`, what opens a page by itself through
  `whenLifted`: nothing moves under a finger.
- **A table may have no phones and throw its own dice** (step 7). Every throw the book asks for takes a number said
  aloud as well (`check.ts` `toldSum`, the fight's keypad, `../dm/fight-vigil.ts` for the saves nobody else makes).
  A hero's hit points are read from one place, `../dm/hero-health.ts`; ask nothing else for them.
- **A check's card keeps what its step promised.** Many books write «Провал — на карточке проверки» into a «Проверка» step: the
  scene's line (`Page.check.line`) is then said on that step's card, by `../dm/check-line.ts` (what of the line is this step's, cut at
  its sentences and outcomes, never reworded) and `master/check-words.ts` (the failure first; after the throw the half that came).
  Ask `waysNamed` which ways a step offers: one line may set a skill two difficulties, and a step is played by its own.
  A step that says all itself gets nothing but an advantage no step names. `scripts/table-packs/check-card.test.ts` asks every book.
- **A rehearsal leaves no trace**: what a page writes with the table while the master tries it out belongs in the list
  of `../dm/rehearsal.ts`, or it stays after the rehearsal.
- **The table's own fight** (ADR 0121): `master/brawl.ts` over `../dm/own-fight.ts`. Look a fight up with `fightOf`, never in
  `campaign.encounters`: the key may be the table's own.
- **Heroes the book does not know** (ADR 0122): `master/guest.ts` over `../own-heroes.ts`, `master/past.ts` over
  `../dm/veterans.ts`. They stand in `campaign.heroes` and `roster` like any other: ask `hero.own` only where the book's own
  description is meant (a path and a pact they have too, `../growth/strangers.ts`), and never look a hero up in the pack by key. A face may come from another
  book: `../faces.ts` answers once `meetFaces` was awaited. A name on a small label goes through `../short-names.ts`.
- **A hero painted for one player** (ADR 0126): `player/maker.ts` the player's pages (`#make-<id>.<pen>`), `master/made.ts` the
  master's, both over `../studio/` (`link.ts` what is asked of `apps/studio`, `sheets.ts` what a device keeps of a seated hero). Such a hero
  is a hero of the table's own whose face is `studio/<id>`; only the master's device keeps `StudioSheet.mine`: print or send none of it.
  A page says nothing of the studio until `studioThere()` answered.
- **A hero grows by choice** (ADR 0123): what was chosen is `Kept.rises`, the rules are `../rises.ts`, the page is
  `../rise-page.ts` for the phone (`../player/card-rise.ts`) and the book (`../dm/hero-rise.ts`). Raise a sheet with `grownTo`
  (`../risen.ts`), never with `atLevel` alone: that one knows the class, not the hero.
- **Figures look at each other** (`facing.ts`): nearly every miniature is painted turned to the right, so `looks/facing.json` names
  the pictures that are not (`l` to the left, `f` no side). A new book's figures are looked through once and named there; ask the
  image model for figures turned to the right.
- **A face is shown whole.** Faces and figures are painted close to the upper edge, so a frame that cuts a picture's height takes
  `object-position: 50% 0`. A frame for a portrait is at most twice as wide as high: any wider, and the library's faces lose
  their eyes or chins whatever the position (`.plate.of-person` in `styles/page.css`, `tests/table/whole-faces.spec.ts`).
- **A story of the master's own** (ADR 0124): `pen/` over `../story/`. The story is `OwnBook` (`../story/types.ts`), and every screen
  gets the `Campaign` that `../story/bind.ts` makes of it: teach a page nothing about it but `campaign.mine`. A change goes through
  `rewrite` (`pen/state.ts`), which keeps it, moves the table's marks (`../story/follow.ts`) and makes the open campaign anew in place;
  the campaign object itself stays the same one. Words are written into fields with `data-pen="<of>:<key>:<field>"`
  (`../story/edit.ts` `write` knows which there are). What is taken out goes through `takeOut` (`../story/gone.ts`), never by a
  `drop…` of `edit.ts` alone, or it cannot come back. Whose dress a book wears is asked of `../story/worn.ts`, never of its id. What
  comes from a file or another device goes through `../story/read.ts`.
- **A page drawn anew by another device's word** goes through `drawAnew` (`../redraw.ts`): it waits for an open slip.
- **On the phone** a critical blow's dice are doubled in one place (`../player/card-crit.ts`: call `paintCrit` after drawing
  buttons that throw damage), a slot is spent by `../player/card-cast.ts`, a held spell tried by `card-focus.ts`.
  The player's notes are for the player: no page of the master's shows `Kept.notes`.
- **What finds faults here**: people with a story and only the screen (`work-orders/GRIMOIRE_7_2026-12-24.md` says how).
