# Current delivery workflow

Updated 2026-10-15. The owner's current AGENTS instructions take precedence over older process banners.

## Game releases from 2026-12-21

The owner requires every new playable version on the existing VPS. This supersedes earlier
local-only delivery and ZIP requirements for this game. Build archives only on explicit request.
The local build, CI and tests must never deploy.

1. Build the site with `pnpm run table:site` and run `pnpm run test:editions`.
2. Publish at [the existing site](https://ltw.vardahei.tech/). The static site on `vardahei-vps` uses
   `/opt/ltw-table/current` and a versioned release under `releases/`. Preserve every book, the relay
   and the hero studio. Keep the previous release for rollback. A matching live version needs no
   redeployment.
3. Compare the published files with the tested build and play the changed part on the public site.
   Report the live release, link and result. If publication or verification fails, report the actual
   running version and the blocker.

## Request — small things in eight books, 2027-01-02

- Owner: «проверь все книги» (2026-12-29), then «поправь» (2027-01-02) on the small things the check had left open.
- A sheet the master is told to give has its text and its buttons on the step's page: 14 places in `ash-testament` (6), `ember-crown` (5),
  `room-608` (1) and `mountain-wedding` (2). Four of them (two in `ember-crown`, two in `mountain-wedding`) were found while the others were corrected.
- What no step gave is given now: «Карточка Наима» (`sky-archipelago`, evening 4), «Когда хочется передохнуть» (`moon-pearl`, before the first
  words) and the find «Чистые строки после точки» (`paper-sea`, evening 8). Double full stops left the heroes' descriptions of `last-ferryman`.
- `handout-no-button` and `prop-no-step` in `scripts/campaign-text/layers.py` hold it for every book with sources.
- **Merged and deployed 2027-01-02** on the owner's «Слить и выложить» (pull request 337, main ae20ea84e, CI green on the request): static release
  `ae20ea84e2e1` = `a9f1163b6cbb` with 13 files changed (eight books, their list, four pages of the illustrated edition). Checked: all 19,647 built
  files by SHA-256 on the server, the 13 as the site serves them, and every corrected step on the live site in Chromium and WebKit, its sheet
  laid on the table and read on the TV page. Relay and studio untouched. Four scenes have a step more near their end: a group that stopped inside
  one of them may see its marks one step off.

## Request — one Lighthouse, 2026-12-29

- Owner: «для чего у нас вообще существует в проекте lighthouse? у нас есть же книга мастера», then «Убрать с сайта»
  (`reviews/OWNER_ONE_LIGHTHOUSE_2026-12-29.json`). The separate edition for three grew from the first demo of the table
  (2026-11-29) and stood beside the shelf's own book of the same name; every change of that book had to be carried into it by hand.
- Removed: `editions/lighthouse/`, its guide and two ZIPs (`docs/design/offline-table/`), its checks (`scripts/offline-table/`), the carrying of
  the text (`lighthouse-edition.ts`), `lighthouse:check-vps`, `lighthouse:lan` and its card on the shelf. The illustrated references stay.
  Sources: git history up to `1cf733de6`. The older sections below speak of it as it was then; their links to its guide lead there.
- The table loses with it, for now: phones and a TV over the home network without the internet, and the edition's own bookkeeping
  (opportunity attacks, grapples, craft, trade, calendar, wear). None of it is planned; each would be the owner's separate word.
- **Merged and deployed 2026-12-29** on the owner's «Слить и выложить» (pull request 335, main a9f1163b6, CI green on the request): static release
  `a9f1163b6cbb` = `1cf733de6524` without `lighthouse/` (616 files) and `downloads/` (2), with two files changed and three new. In the server's
  `nginx.conf` the block of the edition's rooms is gone and its old addresses lead to the shelf (former file: `nginx.conf.bak-20261229-lighthouse`).
  The service `ltw-lighthouse` is stopped, not removed; `saves/`, `profiles/` and `private/` lie on the server as they were. Checked: all 19,647
  built files by SHA-256, the five as the site serves them, the old addresses in Chromium and WebKit, the board under the shelf, 6 journeys of fights
  with a linked phone. Relay and studio untouched. To bring it back: the former release, the former `nginx.conf`, and the service started again.

## Request — a hero painted and written for one player, 2026-12-25

- Owner: «Я хочу добавить функцию создания индивидуального игрока с генерацией портретов и истории персонажа, а также
  чтобы он гармонично вливался в книгу», with four answers (`reviews/OWNER_HERO_STUDIO_2026-12-25.json`). Work order
  `work-orders/HERO_STUDIO_2026-12-25.md`, ADR 0126, report `reports/HERO_STUDIO_2026-12-25.md`.
- **Merged 2026-12-25** (pull request 282, main 7f3e350fb, CI green on the request) and **deployed** the same evening on his words
  «После слияния деплой» and «всем этим займешься ты»: static release `7f3e350fbae6` (the live release `17f021f3c1af` with two files
  changed and three new, 18,321 files compared, the Lighthouse folder identical) and the studio, `/opt/ltw-studio`, image
  `ltw-studio:7f3e350fbae6`, behind `/studio/*` of the site. The keys (OpenAI and Anthropic) the owner put on the server himself.
- One hero was made whole on the site with the real providers: 2.5 minutes, $0.31. It showed that «она» was chosen beforehand on
  the player's first page, so a grey fisherman was painted as a woman; now the player says «она» or «он» before the next page opens.

## Request — a daily copy of the heroes and the tables, 2026-12-25

- `/opt/ltw-studio/data` and `/opt/ltw-relay/tables`, the game's only data that lives on the VPS, had no copy. A script,
  a systemd service and a timer in `apps/studio/deploy/backup/`; how it works and how to restore:
  `apps/studio/AGENTS.md`, "The daily copy". Copies stay on the same machine; another place is the owner's separate word.
- **Installed 2026-12-25** on the owner's «Да, установить»: the timer is active, the first archives (2 files of the
  studio, 10 tables, 9.4 KB together) were unpacked aside and every file's SHA-256 equals the live one. `restore` was
  rehearsed on the server over a temporary folder with a stand-in for docker, not against the working containers.

## Request — the rest of the library (stage D), 2026-12-24

- Owner: «займись доработкой оставшихся кампаний». Work order
  `work-orders/LIBRARY_ROLLOUT_2026-12-24.md`, his words and answers
  `reviews/OWNER_LIBRARY_ROLLOUT_2026-12-24.json`, queue and results `reports/LIBRARY_ROLLOUT.md`.
- 52 books: 47 in full, 5 by their findings only; about three books a pull request, the weakest first.
- Series 1 — «Ярмарка невозможных ремёсел», «Тихая коммутаторная», «Нулевая частота»: **merged
  2026-12-24** on the owner's «да» (pull request 272, main f0da4cd1c, CI green on the request and on
  main) and **deployed** the same night on his «Выложить на сайт» as static release `f0da4cd1c1c0`: the
  live release `1b1130b65858` with six files replaced (the three `book.json`, `packs/index.json`,
  `packs/pickings.json`, `sw.js`). Checked: all 18,948 files by SHA-256, the hosted Lighthouse's 616 byte
  for byte as before (`lighthouse:check-vps` passes), every step of the three books opened on the site
  (431, 395 and 389) without an error. Relay untouched.
- Series 2 — «Приговор под копирку», «Белый пепел на манжетах», «Цветение базальта»: **merged 2026-12-25**
  on the owner's «Слить и выложить» (pull request 273, main d4590abf0, CI green on the request) and
  **deployed** the same night as static release `d4590abf0db5`: the live release `f0da4cd1c1c0` with six
  files replaced (the three `book.json`, `packs/index.json`, `packs/pickings.json`, `sw.js`). Checked: all
  18,948 files by SHA-256, the hosted Lighthouse's 616 as before (`lighthouse:check-vps` passes), every step
  of the three books opened on the site on a laptop (355, 396 and 361) without an error. Relay untouched.
- Two small faults of the client found on the way, 2026-12-25: «Спросят: …» in the Master's Book prints one stop and
  a check's long heading fits a phone (pull request 274, release `89b5da130f0b`, another session); names in that line keep
  their capitals (pull request 275, main 98b80f6ac), chosen by the owner on a card and **deployed** as static release
  `98b80f6aca73`: `89b5da130f0b` with four files (`index.html`, `sw.js`, two `assets/*.js`). Checked: 18,953 files by SHA-256,
  the hosted Lighthouse as before, 12 table journeys and the line itself on the site. Relay untouched.
- Standing words of the owner, 2026-12-25 (cards): every series of the library is merged and deployed without another
  question, after its repairs, critics, proof and green checks; where a book's meaning changes, the recommended variant
  is taken without a card and written into the report with the one not taken. Only the library's books: not other changes
  of the client, the apps, `editions/lighthouse` or Hollowmere.
- Series 3 — «Знамя размером с ладонь», «Кузница чёрного солнца», «Подземелье для тех, кто устал быть
  чудовищем»: **merged 2026-12-25** (pull request 276, main 53c3898cb, CI green on the request) and **deployed**
  the same day as static release `53c3898cb55c`: `98b80f6aca73` with six files replaced (the three `book.json`,
  `packs/index.json`, `packs/pickings.json`, `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's
  616 as before (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop
  (387, 382 and 511) without an error. Relay untouched.
- Series 4 — «Стеклянная Республика», «Суд Фонарей», «Седьмой негатив»: **merged 2026-12-25** (pull request
  277, main ec66d3eca, CI green on the request) and **deployed** the same day as static release `ec66d3ecad78`:
  `53c3898cb55c` with six files replaced (the three `book.json`, `packs/index.json`, `packs/pickings.json`,
  `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's 616 as before
  (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop (437, 436 and 355)
  without an error. Relay untouched.
- Series 5 — «Шестьсот восьмая комната», «Бог с чистой страницы», «Оркестр невозможного сна»: **merged
  2026-12-25** (pull request 278, main 948e270b5, CI green on the request) and **deployed** the same day as static
  release `948e270b5197`: `ec66d3ecad78` with six files replaced (the three `book.json`, `packs/index.json`,
  `packs/pickings.json`, `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's 616 as before
  (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop (373, 363 and 397)
  without an error. Relay untouched.
- Series 6 — «После последнего раунда», «Двор мотыльковых масок», «Касса забастовки»: **merged 2026-12-25** (pull
  request 279, main 08c840c69, CI green on the request) and **deployed** the same day as static release
  `08c840c69551`: `948e270b5197` with six files replaced (the three `book.json`, `packs/index.json`,
  `packs/pickings.json`, `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's 616 as before
  (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop (361, 386 and 382)
  without an error. Relay untouched.
- Series 7 — «Музей ненаступившего завтра», «Школа перепутанных фамильяров», «Море бумажных островов»: **merged
  2026-12-25** (pull request 280, main a9db54249, CI green on the request) and **deployed** the same day as static
  release `a9db54249748`: `08c840c69551` with six files replaced (the three `book.json`, `packs/index.json`,
  `packs/pickings.json`, `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's 616 as before
  (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop (403, 404 and 394)
  without an error. Relay untouched.
- Series 8 — «Дракон уходит на покой», «Экспресс „Тысяча Желудей“», «Тайна Лунной Жемчужины»: **merged
  2026-12-25** (pull request 281, main 17f021f3c, CI green on the request) and **deployed** the same day as static
  release `17f021f3c1af`: `a9db54249748` with six files replaced (the three `book.json`, `packs/index.json`,
  `packs/pickings.json`, `sw.js`). Checked: all 18,953 files by SHA-256, the hosted Lighthouse's 616 as before
  (`lighthouse:check-vps` passes), every step of the three books opened on the site on a laptop (394, 596 and 520)
  without an error. Relay untouched.
- Series 9 — «Долина без последнего звона», «Фонари утонувшего города», «Турнир под Кедровой Луной»: **merged
  2026-12-25** (pull request 283, main cc4c5c978, CI green on the request) and **deployed** the same day as static
  release `cc4c5c9781ee`: `7f3e350fbae6` with seven files replaced (four `book.json`, «Касса забастовки» among them for
  one phrase, `packs/index.json`, `packs/pickings.json`, `sw.js`). Checked: all 18,956 files by SHA-256, the hosted
  Lighthouse's 616 as before (`lighthouse:check-vps` passes), every step of the three books opened on the site on a
  laptop (378, 358 and 442) without an error. Relay and studio untouched.
- Series 10 — «Корона Последнего Угля», «Бархатный Реестр», «Завещание Пепла», and the fights of twenty finished books
  as the app plays them: **merged 2026-12-25** (pull request 285, main 9a64c2420, CI green on the request) and
  **deployed** the same day as static release `9a64c24201c9`: `4985445cc104` with 37 files replaced or added (29 books,
  four pictures of weapons from the kit, `packs/index.json`, `packs/pickings.json`, `sw.js`). The release holds the books of that
  main and the client of `4985445cc104`: the one line of pull request 286 that keeps automated browsers silent is not in
  it. Checked: all 18,962 files by SHA-256, the hosted Lighthouse's 616 as before, every step of the three books opened
  on the site on a laptop (514, 441 and 369) without an error. Relay and studio untouched.
- **How many foes a party meets** (ADR 0127, the owner's request of 2026-12-25 in
  `reviews/OWNER_FOES_BY_PARTY_2026-12-25.json`): every fight of the shelf rolled with dice for each number of foes
  (`scripts/fight-dice`); eleven fights of nine books have other numbers, and at tables of six to eight the foes are
  again the people the book names, equally strong within a kind. **Merged 2026-12-25** on his word «Слить и выложить» (pull
  request 288, main 84d2f50bb) and **deployed** the same night as static release `84d2f50bb3d6`: `9a64c24201c9` with 70
  files replaced or added; it is the whole of that main's site, the line of pull request 286 included. Checked: all
  18,967 files by SHA-256, the hosted Lighthouse's 616 as before, the eleven fights laid out on the site for every
  party size that changed. Relay and studio untouched.
- Series 11 — «Пансион Медного Каньона», «Сад украденной зимы», «Хор Пустых Комнат»: **merged 2026-12-25** (pull request
  289, main 54136a120, CI green on the request) and **deployed** the same day as static release `54136a120dca`:
  `84d2f50bb3d6` with eight files replaced (five books, `packs/index.json`, `packs/pickings.json`, `sw.js`); with it the
  last frame of an evening in «Бархатный Реестр» and «Корона Последнего Угля» holds only what is read aloud. Checked:
  all 18,967 files by SHA-256, the hosted Lighthouse's 616 as before, every step of the three books opened on the site
  on a laptop (407, 379 and 472) without an error. Relay and studio untouched.
- **What a master reads on a fight's card**: «Поле» and «Сколько вас» of 166 fights, which stood only in the books'
  sources, are on the card now, cleaned of hit points that were not the app's; four fights start where their words say.
  **Merged 2026-12-26** on the owner's word «Слить и выложить» (pull request 290, main 5f32ea3ca) and **deployed** the
  same night as static release `5f32ea3cad0d`: `54136a120dca` with 55 files replaced (53 books, `packs/index.json`,
  `packs/pickings.json`). Checked: all 18,967 files by SHA-256, the hosted Lighthouse's 616 as before, thirteen cards
  opened on the site. Client, relay and studio untouched.
- **The figure on a fight's left page** takes only the room its words leave and covers neither a word nor a press.
  **Merged 2026-12-26** on the owner's word «Слить и выложить» (pull request 291, main 3631acf87) and **deployed** as
  static release `3631acf87e70`: `5f32ea3cad0d` with five files of the client changed. Checked: all 18,970 files by
  SHA-256; on the site every turn of two fights at 1440, 1024 and 390 px, and `tests/table/fight-figure.spec.ts` in
  both engines. Books, relay, studio and the hosted Lighthouse untouched.
- Series 12 — «Город на спине Сада», «Выходные у заклинаний», «Голоса отсутствующих»: **merged 2026-12-26** (pull request
  294, main b3fdf08e9) and **deployed** as static release `b3fdf08e9391`: `3631acf87e70` with 13 files replaced (10 books,
  `packs/index.json`, `packs/pickings.json`, `sw.js`). With it sixteen steps of eight books name what changes a throw.
  Checked: all 18,970 files by SHA-256, the hosted Lighthouse's 616 as before, every step of the three books opened on the
  site on three sizes. Client, relay and studio untouched.
- Series 13 — «Соляной Меридиан», «Кухня на краю грозы», «Последний перевозчик»: **merged 2026-12-26** (pull request
  295, main 26d5fa9fa) and **deployed** as static release `26d5fa9faed7`: `b3fdf08e9391` with six files replaced (three
  books, `packs/index.json`, `packs/pickings.json`, `sw.js`). Checked: all 18,970 files by SHA-256, the hosted Lighthouse's
  616 as before, every step of the three books opened on the site on three sizes. Client, relay and studio untouched.
- The fight's pages and the master's sheets — pull requests 292 (the words round the board of a fight are never cut), 293
  (figures side by side share one slip that says whose conditions they are) and 296 (the book's sheets open over any page
  of an evening): **merged 2026-12-26** on the owner's «Слить и выложить» (main 8df2cbe94) and **deployed** together as
  static release `8df2cbe94d50`: `26d5fa9faed7` with five files of the client changed. Checked before the merge on one
  tree with all three: 1129 unit tests, types, lint, format, 40 journeys of the fight and the sheets in both engines;
  after it all 18,973 files by SHA-256. Books, relay, studio and the hosted Lighthouse untouched.
- Series 14 — «Почта Красной Дюны», «Вдовы соляного моря», «Сломанное колесо» (`reports/LIBRARY_ROLLOUT.md`, «Series 14»;
  «Сломанное колесо» has no `source` folder: its source is `fixtures/campaign-library/broken-wheel/book.json` with the table
  editions) — pull request 301, together with the client's pull requests 297 (words round a page and on the cards of a
  fight), 298 (the check's card says what its step left to it), 299 (whole faces) and 300 (a turned tablet keeps the open
  step), as the owner chose («Со следующей серией», «да»): **merged 2026-12-26** (main 6f21630cb) and **deployed** as static
  release `6f21630cb499`: `8df2cbe94d50` with ten files changed (five of the client, three books, `packs/index.json`,
  `packs/pickings.json`). Checked: all 18,976 files by SHA-256, every step of the three books opened on the site on three
  sizes (301, 353, 112), 54 journeys of the client against the site in both engines, the hosted Lighthouse's 616 files as before. Relay, studio and the hosted Lighthouse untouched.
- Series 15 — «Атлас Небесных Островов», «Карнавал Заводных Масок», «Корона из чужих костей» (`reports/LIBRARY_ROLLOUT.md`,
  «Series 15»): **merged 2026-12-26** (pull request 302, main 776f4b619) and **deployed** as static release
  `776f4b6193e4`: `6f21630cb499` with six files replaced (three books, `packs/index.json`, `packs/pickings.json`,
  `sw.js`). Checked: all 18,976 files by SHA-256, the hosted Lighthouse's 616 as before, every step of the three books
  opened on the site on three sizes. Client, relay and studio untouched. From here on three books go out together as they
  become ready.
- Series 16 — «Последняя Орбита», «Караван Белой Ночи», «Пропавший караван» (shelf only: its source is
  `fixtures/campaign-library/ravenford/book.json` with the table editions; `reports/LIBRARY_ROLLOUT.md`, «Series 16»):
  **merged 2026-12-26** (pull request 303, main 626d2f5ed) and **deployed** as static release `626d2f5ede1d`:
  `776f4b6193e4` with six files replaced. Checked: all 18,976 files by SHA-256, the hosted Lighthouse's 616 as before,
  every step (354, 389 and 214) opened on the site on three sizes. Client, relay and studio untouched.
- Series 17, the last — «Дождь по страховому случаю», «Свадьба двух гор», «Аббатство спящих шипов»
  (`reports/LIBRARY_ROLLOUT.md`, «Series 17» and «The whole roll-out»): **merged 2026-12-26** (pull request 305, main
  9f6f0659a) and **deployed** as static release `9f6f0659ad45`, together with pull request 304 of the client (the book's
  cover in WebKit, empty cells of the sheets on phones), on the owner's «да»: `626d2f5ede1d` with eleven files (four
  books, among them «Атлас Небесных Островов» with a heading row in one sheet; `packs/index.json`, `packs/pickings.json`,
  `index.html`, `sw.js`, three assets). Checked: all 18,979 files by SHA-256, the hosted Lighthouse's 616 as before,
  every step (426, 373 and 365) opened on the site on three sizes. Relay and studio untouched. One file of the client
  belongs to the series: `apps/table/src/grimoire/looks/thorn-abbey.ts` hangs the paintings of «Аббатство» on the numbers
  of its steps.
- With it every book of the library is reworked but two, which the owner left out: «Маяк» (6/5/8/8/5/6 in the review) and
  Hollowmere.
- «Маяк Между Ветрами» was reworked after the series in its own session (`reports/LIBRARY_ROLLOUT.md`, «Маяк Между Ветрами»:
  6/5/8/8/5/6 → 8/9/8/9/7/8 at the last reading): **merged 2026-12-26** (pull request 307, main ffed6de69, CI green on the
  request) and **deployed** as static release `ffed6de697b0` on the owner's «Да, сливай»: `9f6f0659ad45` with seven files
  (`packs/lighthouse/book.json`, `packs/index.json`, `packs/pickings.json`, `index.html`, `sw.js`, two assets: the client carries
  this book's outcomes). Checked: all 18,981 files by SHA-256, the hosted Lighthouse's 616 as before (`lighthouse:check-vps`
  passes), every step (423) opened on the site on three sizes. Relay and studio untouched. On his «Сделай как лучше» the
  portable edition takes the book from the shelf (`scripts/table-packs/lighthouse-edition.ts`, `editions/AGENTS.md`), with the
  scenes' scripts and the master's sheets. **Merged 2026-12-26** (pull request 309, main
  43bec34f9, CI green on the request) and **deployed** as static release `43bec34f9beb` on the owner's «Да, выкладывай»:
  `ffed6de697b0` with 27 files, 25 of the 616 under `lighthouse/` and the two archives under `downloads/`. The hosted pages are
  Lighthouse release `79c509e8ee38` now: its `SHA256SUMS` is that of `7f38d6ea909c` with those 25 rows replaced, and the next
  hosted release starts from these files, or the former story comes back. Checked: all 18,981 files by SHA-256,
  `lighthouse:check-vps` passes, all 36 scenes opened on the site on three sizes, and a party begun on the former text keeps its
  outcomes, notes and the council's plan. Rooms, accounts, relay and studio untouched.

## Request — a player's words that did not arrive, 2026-12-29

- Owner: «Исправь и выложи» — the fix, its pull request, the merge on green checks and the site. Main's CI on the merge of
  pull request 326 failed once on `tests/table/own-hero.spec.ts` (iPad): the player's words did not reach the master in 25 seconds.
- Found: a word from the phone that got no answer waited for the link's next beat, up to 30 seconds. Now it goes again after 3, 6
  and 12 seconds, the hero's path too (`apps/table/src/remote/missed.ts`, ADR 0088).

## Request — the comfort of the Master's Book, 2026-12-28

- Owner: «Проверь удобство использования книги мастера. Когда листаешь страницы вперед и назад, взаимодействуешь с элементами
  интерфейса и снова листаешь страницы. Мне кажется там что-то не так», then «Сделай еще полное исследование», and to the proposals
  «Да» and «продолжай пока не устранишь все недочеты и проблемы». Work order, decisions, testers and checks:
  `work-orders/BOOK_COMFORT_2026-12-28.md`.
- Done: the study's twelve proposals and nearly all of the 77 findings of three fresh testers (AI, screen only). Left as matters of
  texts or new features: named at the end of the work order. Not seen by living players, on a real tablet or a television.
- To commit it, open the pull request, merge it on green checks and put it on the site is the owner's «да» of the same day.

## Request — a book for these players, and whether the art suffices, 2026-12-27

- Owner: «Сделай описание для книг чтобы мастер видел что лучше выбрать для определенного состава игроков. Еще проверь, всем ли книгам
  хватает арта и генерированных картинок» (`reviews/OWNER_BOOK_CHOICE_2026-12-27.json`).
- Done: whom each of the 55 books suits, on the shelf and on the title page (ADR 0128); three independent readers checked the words
  against the books, and nearly all of their 80 or so remarks were taken.
- The art: `reports/LIBRARY_ART_2026-12-27.md`. 19 books are painted in full; in 36 the places (299) and portraits (610) were small
  cut-outs or battle maps, and no find is painted. Two fights got the map of the same ground at once. To paint the rest is the owner's word.
- **Merged and deployed 2026-12-27** on his «Давай приступай. Разрешаю» (pull request 313, main 91ecc1db1, CI green): static release
  `91ecc1db177e` = `200c3f2bb30a` with 68 files changed or new. Checked: all 18,660 files by SHA-256, the hosted Lighthouse as before,
  55 title pages and the journeys of the shelf and of the editions on the site. Relay and studio untouched.
- The same words allowed the 299 places: painted that day, see the report. The builder takes `assets/places/<place>.webp` before a battle
  map or a cut-out, and a pack's version now follows its pictures, so a book kept for play without a network gets the new ones.
- **The places merged and deployed 2026-12-27** on his «да» (pull request 314, main 7980b6dee, CI green): static release `7980b6deee36` =
  `91ecc1db177e` with 599 files changed. Checked: all 18,660 files by SHA-256, 549 pictures of places decoded on the site, the journeys of
  the shelf and of the editions, the hosted Lighthouse as before. Relay and studio untouched.
- The same «да» allowed the 610 portraits: painted that day (`assets/portraits/`, 82 of them twice), with 20 figures and 26 small cards of
  people who had been painted as somebody else, see the report. **Merged and deployed 2026-12-27** on his «Да, разрешаю и дальше по
  списку и находкам» (pull request 315, main 94f5938f4, CI green): static release `94f5938f4d02` = `7980b6deee36` with 1,287 files
  changed. Checked: all 18,660 files by SHA-256, 610 portraits decoded on the site and no head cut in 588 frames, ten journeys, the
  hosted Lighthouse (616 files). Relay and studio untouched.
- The same words allowed what is further on the list: 252 finds of the 36 books, four battle maps, the things of «Пропавший караван». Done
  the same evening with a way to show them (ADR 0129). **Merged and deployed 2026-12-27** on his «да» (pull request 316, main 4fc41d043,
  CI green): static release `4fc41d0435b4` = `94f5938f4d02` with 609 files changed or new. Checked: all 19,185 files by SHA-256, every one
  of the 252 finds laid on the table on the site, 22 journeys, the hosted Lighthouse (616 files). Relay and studio untouched.
- The same «да» allowed the texts of the finds that disagree with their scenes to be mended (`reports/LIBRARY_FINDS_TEXT_2026-12-27.md`):
  42 fields in 20 books. **Merged and deployed 2026-12-28** on his next «да» (pull request 317, main ee74d6de9, CI green): static release
  `ee74d6de9f4d` = `4fc41d0435b4` with 61 files changed (20 books, 40 pages of the illustrated edition, the list of books). Checked: all
  19,185 files by SHA-256, the new words and the 252 finds on the site, 8 journeys, the hosted Lighthouse (616 files). Client, relay and
  studio untouched. The record of it: pull request 318, main 7fe8b6f87.
- «и нарисуй находки» (2026-12-28): the other 286 finds of the 36 books are painted, so all 538 have a picture and a unit test keeps it
  (`reports/LIBRARY_ART_2026-12-27.md`, «Остальные 286»). **Merged and deployed 2026-12-28** on his «да» (pull request
  319, main 25a53062c, CI green): static release `25a53062cd85` = `ee74d6de9f4d` with 645 files changed or new. Checked: all 19,757 files by
  SHA-256, every one of the 538 finds laid on the table on the site, the hosted Lighthouse (616 files). Relay and studio untouched.
- The same «да» allowed the 32 places where a find and its scene disagree to be mended: 36 fields in 22 books and one picture
  (`reports/LIBRARY_FINDS_TEXT_2026-12-27.md`, «Found on the second day»). **Merged and deployed 2026-12-28** on
  his next «Да» (pull request 320, main 00819108a, CI green): static release `00819108ab6e` = `25a53062cd85` with 83 files changed (22 books,
  58 files of the illustrated edition). Checked: all 19,757 files by SHA-256, the 83 as the site serves them, the 538 finds on the site, 8
  journeys, the hosted Lighthouse (616 files). Client, relay and studio untouched.

- The check of all 55 books on 2026-12-28 found 283 finds without a picture in the 19 books painted in November. Done the same day: all 283
  painted, so every one of the 821 finds has a picture and the unit test holds it for every book (`reports/LIBRARY_ART_2026-12-27.md`,
  «Находки остальных 19 книг»). 40 places where a find and its scene, handout or painted item disagree are written down, not mended
  (`reports/LIBRARY_FINDS_TEXT_2026-12-27.md`). **Merged and deployed 2026-12-28** on his «Слить и выложить» (pull request 322, main
  53563ab2c, CI green): static release `53563ab2c596` = `00819108ab6e` with 606 files changed or new. Checked: all 20,323 files by SHA-256,
  the 606 as the site serves them, every one of the 283 finds on the site and one of each book on the TV, 8 journeys, the hosted Lighthouse
  (616 files). Client, relay and studio untouched.

- Those 40 places, begun on his word the same day: 28 mended (39 fields and one place in 14 books, the portable Lighthouse and its archive
  with them), 12 looked at and left. Nine painted things that say otherwise are listed for him, not painted again (same report, «For the
  owner»). **Merged and deployed 2026-12-29** on his «Да, сливай и выкладывай» (pull request 324, main 7fd52673c, CI green on the
  request): static release `7fd52673c49f` = `83b41e936daf` with 47 files changed (14 books, `packs/index.json`, `packs/pickings.json`,
  `sw.js`, 29 files of the illustrated edition, one archive). Checked: all 20,334 files by SHA-256, the 47 as the site serves them, 1,650
  unit tests and 35 of 36 journeys on the merged tree (the 36th, `solo-ravenford`, counts on CI's shelf of four books and met all 55), 12 on
  the site. Client, relay and studio untouched.
- The hosted Lighthouse (`/lighthouse/`) took those words after it: **merged and deployed 2026-12-29** on the owner's «Слить оба и выложить»
  (pull request 329, main 1cf733de6) as Lighthouse release `12801823eaff` in static release `1cf733de6524` = `6c3425f08194` with one of
  20,336 files changed. Pull request 330 had meanwhile changed six more places of the book; request 333, which was to carry them over, was
  closed when the owner decided to take the edition off the site (above).

- «перересуй чтобы все выглядело идеально» (2026-12-29), on the nine finds with something behind the arch: all 821 were laid under their
  altarpieces, corners and sides, by the session and by four independent readers, and 76 in 37 books painted on from a little farther away
  (`reports/FINDS_IN_VIEW_2026-12-29.md`). `inView` in the manifests and `altar-room.test.ts` hold it. **Merged and deployed
  2026-12-29** on his «Слить и выложить» (pull request 331, main cdcc1368c, CI green on the request): static release `cdcc1368ca25` =
  `573018fb029c` with 154 files changed (152 pictures, `packs/index.json`, `sw.js`). Checked: all 20,336 files by SHA-256, the 154 as the
  site serves them, all 76 finds photographed on the site's TV (Chromium), 8 journeys, the hosted Lighthouse (616 files). Client, relay and
  studio untouched. Not checked: a real TV over AirPlay.

## Request — what the library's roll-out left, 2026-12-27

- Owner: «Исправь первых три пункта» (`reviews/OWNER_LIBRARY_DEBTS_2026-12-27.json`): the illustrated edition with the old texts, the
  players' pages with the numbers of the former builds, the soft variant of «Карнавал Заводных Масок». What was done and how it was
  checked: `reports/LIBRARY_ROLLOUT.md`, «The debts»; the tool: `scripts/studio-pages/AGENTS.md`.
- After a change of a text, a hero's build, a fight or a battlefield run `node scripts/studio-pages/cli.ts`; a unit test asks for it.
- **Merged 2026-12-27** on his «да» (pull request 311, main 2b0a6f3c5, CI green on the request; one of its jobs first hung for 55 minutes
  in the checkout of GitHub's machine) and **deployed** the same day as static release `200c3f2bb30a`: `43bec34f9beb` with 1,709 files
  changed or new (1,706 under `illustrated/`, `packs/clockwork-carnival/book.json`, `packs/index.json`, `packs/pickings.json`) and 637 taken
  away, all under `illustrated/` (540 packages, 95 pictures that moved within the folder, two shared tokens). The release is that main and
  one commit more, pull request 312: a look at what would leave the site showed that the first build had dropped 54 pictures of
  Hollowmere and the old Ravenford. Checked: all 18,653 files by SHA-256, the hosted Lighthouse's 616 as before (`lighthouse:check-vps`
  passes), the four journeys of the editions, every step of «Карнавал» (471) on a laptop and a phone, eleven pages of the edition with
  their 401 pictures on the site. Client, relay, studio and the hosted Lighthouse untouched.

## Request — the Master's Book, a completely new web client, 2026-12-22

- Owner: «Задача - сделать тот самый совершенный дизайн для проекта. … Работаем над абсолютно новой
  веб-версией.» Of eight prototypes he took the eighth, «Книга мастера» (2026-12-23: «Да, берём»);
  later «Делаем основной» made it the only client (ADR 0120). All his words and answers are in
  `reviews/OWNER_GRIMOIRE_2026-12-23.json`, the plan in `docs/GRIMOIRE_PLAN.md`, the design in
  `docs/design/grimoire/`.
- Eleven steps, 2026-12-23 and 24: ADRs 0116–0125, `work-orders/GRIMOIRE_1…11`,
  `reports/GRIMOIRE_1…11`. The code is `apps/table/src/grimoire/` (its own `AGENTS.md`); packs,
  saved games, addresses and codes are those of the client before it. The relay has a new route
  (`/move`, ADR 0116) and answers the older client as before.
- Status: on «сливай, выкладывай» and «ну слей и выложи на сайт» (2026-12-24) pull request 270 was
  **merged** (main 38fb090cc) and **deployed** the same evening: the relay first (`/move`; its former
  source is `src.bak-20261224-grimoire`), then static release `38fb090cc771`, which is the live
  release `77f70e89926b` with 5 files changed and 921 new. All 18,321 files compared by SHA-256; the
  616 files of the hosted Lighthouse are byte for byte as they were (`lighthouse:check-vps` passes).
  Checked on the site: the shelf, five books, the TV and a phone in a clean browser without an error;
  43 journeys in the two browsers, of which one fell when four runs at once met the relay's limit of
  150 posts a minute from one address, and passed by itself. The native apps were not rebuilt.
- He did not wait for hosted CI, which was still playing the journeys. It found four things: the
  chapters' page of the smallest phone (320 px) two pixels too wide with Linux's letters, and three
  journeys that asked too strictly (an old sentence of the Lighthouse, a number on the TV read in two
  questions, a file name's spaces). Mended in the pull request after it.

## Request — review of every campaign and the first fixes, 2026-12-21

- Owner: «Прочти все кампании в проекте. Определи проблемы. Предоставь план по решению проблем и
  подготовь список улучшений.» The review of all 56 campaigns, its plan and the list of improvements
  are in `reports/CAMPAIGN_LIBRARY_REVIEW_2026-12-21.md`.
- On «Да, приступай» the first step was done: 27 of the 28 critical findings and the mechanical
  mismatches (hero roles that named another class, one difficulty, one text kept in two versions),
  one pull request per series — 249 fantasy, 250 mixed ages, 251 solo and shelf, 252 dark fantasy,
  253 collection, 254 noir. Texts went through `scripts/campaign-text/spread.py` into every copy.
- Status: **merged 2026-12-21** on the owner's «Да» (main fbc00a2d0) and **deployed** the same
  evening on his «да» as static release `fbc00a2d00c3`: the live release `7f38d6ea909c` with 31
  files replaced (29 books, the shelf's index, the service worker). The Lighthouse folder on the
  site is another session's newer build and was left byte for byte as it was, so
  `pnpm run lighthouse:check-vps` (which compares it with `editions/lighthouse`) fails before and
  after. Checked on the site: all 18,019 files by SHA-256, 42 table journeys and 4 edition journeys,
  each of the 29 books opened in a clean browser without errors.
- The two iPad journeys that failed now and then in hosted CI (`lighthouse-combat.spec.ts:124`,
  `fight-phone.spec.ts:9`) were fixed in pull request 257 (main d1692d3a9, merged by the owner
  2026-12-22) and **deployed** on his «Выложить после CI» as static release `d1692d3a94cd`.
- On «сделай Шаг B» (2026-12-22) the plan's stage B — the gate: `scripts/campaign-text/layers.py`
  adds the layer rules to the audit (source against the DM book and the packages, a hero's card
  against the table sheet's class, a check card's difficulty against the script steps, clues and
  handouts nothing refers to, a handout given before its `unlock`, «вчерашний» in the name of a
  thing played on several evenings, and the count of checks with a way «без броска», which may
  only fall — 1,158 of 1,323 on that day); the audit now reads «Сломанное колесо» and «Пропавший
  караван» and runs in hosted CI's «Static checks». The rules found seven places; five are fixed
  in the same pull request through the text tools: a sentence that stood in the copies and not in the source
  (`seventh-negative`), a question swapped in the DM book (`bellwether-hollow`), a sentence
  doubled in every copy (`museum-midnight`), two handouts given earlier than their `unlock` said
  (`clockwork-carnival`, `silent-frequency`); two more are exceptions with reasons (`salt-widows`,
  `glass-republic`). Standard: `docs/CAMPAIGN_TEXT_STANDARD.md` §11. Status: **merged
  2026-12-22** on the owner's «Слить после CI» (pull request 258, main 703af5a10, CI green) and
  **deployed** the same day on his «да» as static release `703af5a10f24`: the live release
  `d1692d3a94cd` with six files replaced (the five books' `book.json` and `packs/index.json`); the
  Lighthouse folder stayed byte for byte. Checked on the site: all 18,021 files by SHA-256, the
  five books opened in a clean browser with the corrected texts and no errors, 365 of 366 table
  journeys and 4 edition journeys; the one that failed in the hour-long run
  (`holds.spec.ts:106`, iPad) passed when its file was run alone — the cause was not looked for.
- Owner 2026-12-22, «приступай к этим заданиям» (pull request 255, the plan's stages C–F, the two
  iPad journeys that failed now and then) and his answers the same day: pull request 255 — «Слить
  после CI»; after the pilot of stage C — a stop for his own check of the three books before the
  roll-out of stage D; a book keeps its number of evenings, and the DM's guide may offer a shorter
  run (which evenings to skip and what to retell); Hollowmere is not touched; of the six open
  questions of `reports/CAMPAIGN_WEAK_BOOKS_2026-12-10.md` — the risky move of «Турнир под Кедровой
  Луной» is rolled against Сл 15, the endings' conditions of «Почта Красной Дюны» are rewritten so
  that the weight of earned facts decides, the stock of living lanterns in «Сад украденной зимы» is
  reduced, and the ending's name in «Выходные у заклинаний», the rule of death in «Последний
  перевозчик» and the two renamed scenes stay as they are; the portable Lighthouse's own text copy
  — a report only.
- **Stage F — text outside the reading** (this pull request): the kept session pages of five books
  no longer print «Если Если» (234 places); the READMEs of 21 books say what their books say now
  (classes of the heroes, numbers, mechanics, file lists; dated records left as written); the
  audit and `dump.py` read the pocket's passers-by — 1,256 texts in 53 books stood under a key
  that elsewhere names references, so no rule ran on them and the review's packs did not show
  them (the books pass as they stand; two clue cards of «Сломанное колесо» were under the minimum
  and got a sentence each); `reports/LIGHTHOUSE_PORTABLE_TEXT_DIFF_2026-12-22.md` compares the
  portable Lighthouse's texts with the book (33 contradictions of fact, mostly in its rehearsed
  routes and detours; every difficulty, clue, handout and fight number agrees), and the one slip
  it found on the book's side — Ильер in the Bazaar's scene instead of the glassmaker — is
  corrected. `growth.json` is read with each book's rework in stages C and D, not as a pass of its
  own. Merged 2026-12-22 on the owner's «Слить все три» (pull requests 260, 261 and 262, main
  5a6585fc5, CI green).
- The two iPad journeys: `groups.spec.ts:170` waited for a card that was already on the screen and
  left before the hero was kept (pull request 260, the journey only); `holds.spec.ts:106` did not
  fail in 260 runs under load and a slow network, and nothing was changed for it.
- Pull request 255 («Приговор под копирку») is merged (main ce3804c32).
- **Deployed 2026-12-22** on the owner's «Слить и выложить»: pull requests 264 and 265 merged (main
  7f518dd26) and the site moved to static release `7f518dd26046` — the release `703af5a10f24` with
  52 files replaced or added: six books («Приговор под копирку», «Турнир под Кедровой Луной»,
  «Почта Красной Дюны», «Сад украденной зимы», «Маяк», «Сломанное колесо»), the table's client with
  the place for a master sheet, the shelf's index and the 40 illustrated session pages without «Если
  Если». Checked: 18,024 files by SHA-256, the live Lighthouse folder byte for byte as before, the
  six books opened in clean browsers with their new texts and no errors, 28 table
  journeys and 4 edition journeys against the site.
- **Stage C — the pilot of three books, merged and deployed 2026-12-22:** «Десятина пепельных
  рыцарей» (pull request 266), «Поддельная весна» (267), «Бюро украденного дождя» (268). Each was
  reworked in three rounds, read after the first two by an independent critic with the review's own
  brief, and read whole once more by a proof-reader who repaired and did not judge. Last readings,
  before the third round (plot / twists / descriptions / dialogue / branches / play): 7/7/8/7/7/6,
  8/7/8/8/7/7 and 7/6/8/8/6/6, no critical finding; the review had given 4/2/7/6/4/3, 4/3/7/7/4/3
  and 4/5/7/6/4/4. The readings were made by another model than the review: on the unchanged text of
  «Поддельная весна» it gave 5/4/7/6/4/4, so about a point of the weak aspects' rise is the model.
  Nobody has played the books at a table.
- Made for the pilot and used by the roll-out: the table shows a book's «Лист мастера» under
  «Начало» and on every evening's opening (pull request 265); the audit asks that a script calls
  for the roll before the steps that hang on it (264). Both merged and deployed.
- What the pilot taught: a scene's script may be replaced whole (`steps.py`) and has to be once its
  check decides something; the faults that came back in every book were texts read aloud written
  for one lucky branch, promises no later evening paid, an ending or a state left out, and a secret
  a player's obvious question opens. By the agents'
  own counts a book took about two million tokens with its readings, the first writers' part not
  counted.
- **The pilot's books deployed 2026-12-22** on the owner's «слить и выложить» after the reading pages
  were sent to him (main 77f70e899): static release `77f70e89926b`, the release before it with five
  files replaced (the three `book.json`, `packs/index.json`, `sw.js`). Checked: 18,024 files by
  SHA-256; all 24 evenings and 72 scenes of the three books opened on the site in an iPad browser
  with no errors; `pnpm run lighthouse:check-vps` passes.
- Stage D, the roll-out to the other books, followed on 2026-12-24 (above); `editions/illustrated` was regenerated as a whole on
  2026-12-27.

## Request — a short campaign for one player, 2026-12-20

- Owner: «Сделай, только добавь мужского персонажа - игрока…»
  (`reviews/OWNER_RAVENFORD_SOLO_2026-12-20.json`); work order
  `work-orders/RAVENFORD_SOLO_2026-12-20.md`, ADR 0115 (proposed).
- Status: **merged 2026-12-20** as main 7bd55b020 (PR 244, after PR 243), **deployed** the same
  day as static release `7bd55b02`. «Пропавший караван» (`ravenford`) is the shelf's 55th book: three evenings for
  three players, or for one with a companion the DM leads (the owner's third hero, Тобин Нокс). Report `reports/RAVENFORD_SOLO_2026-12-20.md`.

## Request — the heroes' development in every campaign, 2026-12-14

- Owner: «В «Маяке Между Ветрами» появилась система развития героев. Нужно сделать это для всех
  кампаний.» (`reviews/OWNER_HERO_GROWTH_2026-12-14.json`); work order
  `work-orders/HERO_GROWTH_2026-12-14.md`, ADR 0114 (proposed).
- Status: **merged 2026-12-20** (PR 243, main 5994f5bbf), **deployed** the same day as static release `7bd55b02`.
  «Пути героев и уговоры» of the three-hero edition are in the table client for every book of the
  shelf: the card, the DM's book, both kept in one record over the relay as it is deployed, paper.
  Each of the 54 books has its own `growth.json`: two paths for each of 397 heroes and a pact for
  every two heroes of a book. Completion report `reports/HERO_GROWTH_2026-12-14.md`.

## Request — the portable Lighthouse for three, 2026-12-17 to 2026-12-20

Pull request 245 **merged 2026-12-20** as main afab3fc73 and **deployed** the same evening (release
`afab3fc7`). The work was done on the layout before 2026-12-13 and moved to `editions/lighthouse/` when
main was merged in. The recurring spell effects and icons, finished later that night in the same old
layout, followed in branch `claude/lighthouse-recurring`.
Scope `work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md`.

On 2026-12-20 the owner requested a usability review, automated calculations and device synchronization for [recurring spell effects](design/offline-table/README.md#периодические-эффекты), plus missing icons across the project. The portable book handles damage, healing and repeat saves at the target’s turn boundaries, in the same write as the turn. It keeps private receipts and progress in v35. See the [local report](../reports/OFFLINE_RECURRING_2026-12-20.md) for device checks and icon coverage.

On 2026-12-20 the owner requested a usability check, automatic tracking, synchronization and a retest for [temporary spell effects](design/offline-table/README.md#эффекты-заклинаний) in the portable Lighthouse edition. The DM confirms player proposals. The book owns targets, duration, concentration links, combat adjustments and the v34 save. The DM may share the remaining round count on the display. See the [local report](../reports/OFFLINE_SPELL_EFFECTS_2026-12-20.md).

On 2026-12-20 the owner requested automatic calculation, device synchronization, usability fixes and repeat verification for [spell areas, targets and saves](design/offline-table/README.md#заклинания-по-области). The portable Lighthouse book resolves table-agreed areas for Asya. Players can propose a template and square. The DM confirms application and chooses whether to highlight the public field. The book handles the shared roll, individual saves, slot, action, health and concentration in one operation. See the [report](../reports/OFFLINE_AREA_2026-12-20.md). This work covers the local edition only.

On 2026-12-20 the owner requested automatic calculation, device synchronization and a second usability check for [combat spells, slots and Concentration](design/offline-table/README.md#заклинания-в-бою). The portable Lighthouse book resolves Healing Word and tracks Detect Magic for Asya. A custom spell records the action, slot and optional concentration duration. The table determines its effect and the DM describes magical discoveries. The private book and the owning seat share the result. See the [report](../reports/OFFLINE_SPELLS_2026-12-20.md) and the two local archives. Publication, deployment and server changes remain outside this work.

On 2026-12-20 the owner requested automatic resolution, synchronization, usability fixes and repeat verification for [grappling, pushing and knocking prone](design/offline-table/README.md#захваты-и-толчки). The portable Lighthouse book resolves the target’s save, tracks who holds whom, validates forced movement and handles escape, dragging, crawling and standing. See the [assessment](../reports/OFFLINE_GRIP_2026-12-20.md).

On 2026-12-20 the owner requested automatic tracking, device synchronization, usability fixes and repeat verification for [Dash, Disengage, Dodge, Help and Ready](design/offline-table/README.md#приёмы-в-бою). The portable Lighthouse book accounts for movement and combat effects, including reaction costs and pending hits. The DM or owning player judges the trigger. The DM settles damage and adjudicates custom tasks. See the [assessment](../reports/OFFLINE_TACTICS_2026-12-20.md).

On 2026-12-20 the owner requested a usability check, automatic calculation, device synchronization, fixes and repeat verification for [opportunity attacks](design/offline-table/README.md#провоцированные-атаки). The portable Lighthouse book interrupts a confirmed route before leaving reach. The DM can strike, invite the hero's phone on the public field, or pass. The DM settles damage before continuing. The book preserves the reaction, the walked distance and any unresolved hit in v29 saves. See the [report](../reports/OFFLINE_REACH_2026-12-20.md).

On 2026-12-20 the owner requested automatic tracking, synchronization and a usability check for [actions, bonus actions and reactions](design/offline-table/README.md#действия-в-бою). The portable Lighthouse book accounts for attacks, dashes and known ability costs. The owning phone can mark a reaction on another turn. The book keeps this history in v28 copies. See the [results](../reports/OFFLINE_ACTIONS_2026-12-20.md).

On 2026-12-20 the owner requested automatic calculation, synchronization, usability fixes and repeat verification for [combat movement](design/offline-table/README.md#перемещение-в-бою). The portable Lighthouse book prices paths around obstacles using speed, difficult terrain and remaining movement. A connected active player can propose a destination on the public board. The book checks and confirms it. Local terrain or movement expenditure enables v27 book saves. See the [results](../reports/OFFLINE_MOVEMENT_2026-12-20.md).

On 2026-12-19 the owner requested a usability check, automatic calculation, synchronization, fixes and repeat verification for [distance, weapon range, cover and line of sight](design/offline-table/README.md#расстояние-укрытия-и-видимость). The portable book checks attacks against current positions, confirmed terrain, weapon and weather. Phones have an independent ruler and the DM can show a line on the public board. New attacks, annotated fields and custom ranges use v26 copies. See the [results](../reports/OFFLINE_SIGHT_2026-12-20.md).

On 2026-12-19 the owner requested a usability check, automatic resolution, synchronization, fixes and repeat verification for [weapon attacks against defense](design/offline-table/README.md#атака-по-цели) in the portable Lighthouse campaign. The book offers a single attack to a seat, determines the result and waits for a DM ruling on damage. Version 25 introduced private attack history. See the [assessment](../reports/OFFLINE_ATTACKS_2026-12-19.md) and [work order](../work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md).

On 2026-12-19 the owner requested a usability check, automatic recalculation, synchronization and repeat verification for [equipment effects on scores, defense, attacks and damage](design/offline-table/README.md#свойства-снаряжения). The local book assigns item properties. The owning sheet, DM controls and pending rolls derive values from the same level and equipment. Standalone play has its own editor. See the [verification report](../reports/OFFLINE_EFFECTS_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [equipping, replacing, wearing down and repairing gear](design/offline-table/README.md#снаряжение-и-ремонт). Each hero and the DM share that hero’s equipment and repair history through the local book. The book resolves conflicting actions and checks supply costs. Standalone sheets keep their own records. See the [verification report](../reports/OFFLINE_GEAR_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [resource gathering, recipes, crafting, upgrading and material costs](design/offline-table/README.md#сбор-ресурсов-и-мастерская). The DM opens finite sources and recipes. Connected players plan work and use their own bags. The book records consumption and output together. Linked sheets can browse. Independent files track a separate local party. See the [verification report](../reports/OFFLINE_CRAFT_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [merchants, buying and selling, stock and prices](design/offline-table/README.md#купцы-и-торговля). The DM publishes offers. Players on the local network trade from their own bags using the party purse. The book settles trades and records the receipts. Linked windows browse, and independent sheets use their own party. See the [assessment and verification](../reports/OFFLINE_MARKET_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [finding loot, sharing trophies and receiving rewards after battles and encounters](design/offline-table/README.md#добыча-и-награды). The DM publishes a find and confirms the split. Phones share search proposals, requests and receipts. The book commits items, coins and party XP together. A linked sheet shares the discussion and result. Independent sheets use their local party. See the [assessment and verification](../reports/OFFLINE_LOOT_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [travel encounters, ambushes and hazards](design/offline-table/README.md#встречи-в-пути). The book draws or prepares a situation, shares the first sign, handles per-hero checks and lets the DM reveal the danger or finish with a confirmed delay. The map on TV can show the sign by explicit choice. See the [assessment](../reports/OFFLINE_ROAD_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [stops, overnight camps, fatigue, food and water](design/offline-table/README.md#привалы-и-ночлег). Players request stops, answer plans, take watches, record their own fatigue and update shared provisions. The DM confirms participants, duration, costs and recovery. The table keeps shared camp details off TV. Book and standalone sheet copies with camp entries use version 18. See [report and checks](../reports/OFFLINE_CAMP_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [weather, travel and combat conditions](design/offline-table/README.md#погода-и-условия). The DM publishes conditions to linked sheets and LAN players. Travel estimates can advance game time with explicit confirmation. Movement cost, visibility and shooting guidance leave combat decisions with the table. TV receives an optional summary with the public map or battle. Book and standalone sheet backups with weather use version 17 or later. See the [report and checks](../reports/OFFLINE_WEATHER_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, fixes and repeat verification for [game time, day and night, quest deadlines and events](design/offline-table/README.md#время-и-события). The DM advances fictional time manually, sets deadlines and decides which events to share. Players can add team reminders. The book sends the public schedule and quests to linked sheets and LAN seats. TV receives no schedule. Calendar edits use backup version 16 or later. See the [report and checks](../reports/OFFLINE_TIME_2026-12-19.md).

On 2026-12-19 the owner requested a usability check, synchronization, repairs and repeat verification for [decisions, consequences and plot developments](design/offline-table/README.md#решения-и-последствия). Players can propose entries. The DM confirms shared decisions and consequences. Only reviewed public text and clearly marked proposals go to the sheets. The DM’s private notes, scene references, future prompts and choices stay in the book. See the [assessment](../reports/OFFLINE_DECISIONS_2026-12-19.md).

On 2026-12-18 the owner requested a usability check, synchronization, repairs and repeat verification for [clues, hints and mysteries](design/offline-table/README.md#улики-и-тайны). The master prepares each disclosure, confirms observations and controls solutions. Players share observations and theories. LAN seats and linked player windows receive the book’s published records. Standalone sheets keep a separate record. See the [assessment](../reports/OFFLINE_CLUES_2026-12-18.md).

On 2026-12-18 the owner requested a usability check, synchronization, repairs and repeat verification for [acquaintances, relationships and promises](design/offline-table/README.md#знакомые-и-обещания). Only the master introduces a contact to connected players. Both roles record meetings and promises. The book owns the shared history across LAN and linked windows. Standalone sheets keep their own list. Private annotations and public cards are separate, and the TV receives no list. See [assessment](../reports/OFFLINE_CONTACTS_2026-12-18.md).

On 2026-12-18 the owner requested a usability check, synchronization, repairs and repeat verification for the [world map](design/offline-table/README.md#карта-мира), discoveries and party travel. The Lighthouse book records arrivals separately from page navigation and the TV camera. The DM discloses the map and confirms movement. Connected players can suggest discovered destinations. See the [assessment](../reports/OFFLINE_WORLD_MAP_2026-12-18.md).

On 2026-12-18 the owner requested a usability check, synchronization, repairs and repeat verification for tasks, objectives, completion and the adventure journal. See [quests and journal](design/offline-table/README.md#задания-и-журнал) and [assessment](../reports/OFFLINE_QUESTS_2026-12-18.md). The Lighthouse book stores the team’s journal for connected seats. Checkmarks do not resolve scenes or award XP. Publishing a copy of a private note requires an explicit action.

On 2026-12-18 the owner requested a usability pass, synchronization, fixes and repeat checks for XP, levels and hero development. See [XP and levels](design/offline-table/README.md#опыт-и-уровни) and [the assessment](../reports/OFFLINE_GROWTH_2026-12-18.md). The portable Lighthouse book now supports levels 3–5 for its starting heroes. The book awards XP on LAN, the owner of a seat or the DM confirms one eligible level at a time. The personal story path stays separate.

On 2026-12-18 the owner requested an assessment, synchronization, fixes and repeat checks for hit points, damage, healing and conditions. See [health at the table](design/offline-table/README.md#здоровье-и-состояния) and [the assessment](../reports/OFFLINE_HEALTH_SYNC_2026-12-18.md). The portable book records confirmed changes for each hero. Only that hero's connected sheet receives the record. Private reminders stay in the book.

On 2026-12-18 the owner requested a usability check, synchronization, fixes and another check for character abilities and rests. See [the guide](design/offline-table/README.md#способности-и-отдых) and [the assessment](../reports/OFFLINE_POWERS_2026-12-18.md). At a connected table, the book persists counters and records for each hero, sends them to that seat and confirms short and long rests. The independent sheet handles local rests. Copies with those records use version 8. Personal bag entries require explicit copying. The story moves, world engine, server edition and deployment remain separate.

On 2026-12-18 the owner asked to assess, synchronize and recheck inventory, transfers and the team purse. See [the guide](design/offline-table/README.md#рюкзаки-и-общая-казна) and [the assessment](../reports/OFFLINE_INVENTORY_2026-12-18.md). The master book persists the three inventories and treasury together, including them in version 7 backups when modified. The LAN room relays seat-bound requests and returns only that hero’s inventory and the team's cash log. Legacy ability entries and private notes stay local. Standalone files retain same-device play. The server edition and deployment are unchanged.

On 2026-12-18 the owner asked to check and fix play across the master’s book, phones and shared display, then verify again. See [local network play](design/offline-table/README.md#игра-по-wi-fi) and [the assessment](../reports/OFFLINE_LAN_2026-12-18.md). The master can start a table explicitly from the unpacked edition. The book stays on loopback. Separate role codes join the three seats and one display. The transport carries current sheet health to the master and confirmed public play to guests. File-only play, local backups and the server edition stay separate. No deployment or external service is involved.

On 2026-12-18 the owner requested a usability check, fixes and a repeat check for starting a party, joining and choosing a hero. See the [first game assessment](../reports/OFFLINE_START_2026-12-18.md). The book offers unused local numbers and opens a single shared sheet on request. A separate player device selects its number locally. Players coordinate hero choices and rolls aloud. Each role keeps its own names and records. The server edition and publication remain outside this work order.

On 2026-12-18 the owner requested a usability check, fixes and a repeat check for pausing and resuming the offline game. See the [save and resume assessment](../reports/OFFLINE_RESUME_2026-12-18.md). The book opens the last scene and retains the bookmark as a separate shortcut. An explicit save keeps up to two distinct copies per role and party in the browser. Loading a file, a local save or a history point requires review and confirmation. The DM may reopen a restored encounter privately. Each device still needs its own export for transfer.

On 2026-12-18 the owner requested a usability check, fixes and a repeat check for dice and skill checks on both sides of the table. The [dice assessment](../reports/OFFLINE_DICE_2026-12-18.md) covers direct and prepared rolls, manual entry, TV confirmation and results. The book alone compares a roll against the scene difficulty. Recent results are window-local and vanish on reload. Browser sessions exercise the portable edition. Play with people at a physical table remains open.

On 2026-12-18 the owner requested a combat usability assessment, fixes and a repeat check for both sides of the table. The [combat assessment](../reports/OFFLINE_BATTLE_2026-12-18.md) covers the three Lighthouse encounters. The DM controls turn order, conditions, health and disclosure. The TV draws the last confirmed move from already public positions. The archive tests simulate the table in browser windows. In-person play remains open.

On 2026-12-18 the owner requested a usability check of the DM’s TV controls and the players’ view of the shared screen, repairs and a repeat check. The [display assessment](../reports/OFFLINE_TV_2026-12-18.md) covers the private preview, neutral opening, confirmed live frame, map, public board and dice. The browser comparisons do not establish readability at a physical table.

On 2026-12-17 the owner also requested a phone usability check of the player sheet, fixes and a repeat check. The [sheet assessment](../reports/OFFLINE_PLAYER_PHONE_2026-12-17.md) compares the original archive with the updated sheet in two mobile browser engines. Both portable editions include the sheet. Physical device testing is still open.

On 2026-12-17 the owner asked to fix the usability findings in the DM book and add quick scene controls. The [repeat assessment](../reports/OFFLINE_QUICK_SCENE_2026-12-17.md) covers the search preview, island route, council, handouts and an optional reading mode under the same offline work order. Physical table acceptance remains with the owner.

## Website integration, 2026-12-13

The owner requested the merge into main and deployment to the existing VPS.
See `work-orders/LIGHTHOUSE_SITE_2026-12-13.md`. The site build is `pnpm run table:site`.
It includes the published Lighthouse fixes from PR 242, the offline shelf and its current packs.
The three-hero game and illustrated references live under `editions/` with separate state.

## Local playtest delivery follow-up, 2026-12-12

`work-orders/TABLE_PLAYTEST_2026-12-12_RETEST_3.md` continues the previous playtest.
The local relay matches the room, campaign and hero before delivering a personal gift.
The book keeps the draft for retry. This is a trusted table with no identity check.
Client and relay must be updated together. Real TCP and browser checks remain open.
See `reports/TABLE_PLAYTEST_2026-12-12_RETEST_3.md` and `handoffs/TABLE_PLAYTEST_2026-12-12_RETEST_3.md`.
On 2026-12-21 the owner said «Перенести и выложить»: all three passes were carried onto main
(branch `claude/table-playtest-1212`) and deployed with the relay. The retest-3 report and handoff
named above were never written; the routing change is covered by its unit tests and the table journeys.

## Local playtest retest, 2026-12-12

The owner continued the same playtest scope in `work-orders/TABLE_PLAYTEST_2026-12-12_RETEST_2.md`.
The second local pass joins isolated book, player and TV clients via the relay over in-memory
HTTP streams. It covers all six Lighthouse island orders and corrects request states, HP
dialog keyboard handling, the DM's phone hint, level corrections with existing codes and group
restore counts. The original handoff is a historical snapshot.
See `reports/TABLE_PLAYTEST_2026-12-12_RETEST_2.md` and
`handoffs/TABLE_PLAYTEST_2026-12-12_RETEST_2.md`. Real TCP and browser checks remain open.
No merge or deployment.

## Local playtest follow-up, 2026-12-12

The owner's «приступай» after the 11 December session covers findings 01–20 for the table.
Work order `work-orders/TABLE_PLAYTEST_2026-12-12.md` starts at `594533c8b`. The local client
and relay changes are pending owner disposition. The network and browser checks remain open.
See `reports/TABLE_PLAYTEST_2026-12-12.md` and `handoffs/TABLE_PLAYTEST_2026-12-12.md`.
No merge or deployment.

## Request — the rest of the list, 2026-12-10

- Owner: «Давай сделаем все что еще осталось в работе»
  (`reviews/OWNER_LIBRARY_REST_2026-12-10.json`): the two text passes over the library, the 13
  weak books of the story critique, the owner's decisions on the Warlock's age and the few Bards
  and Druids, and the site.
- Part 1, the books written the table's way — work order
  `work-orders/LIBRARY_TABLE_WORDS_2026-12-10.md`, branch `claude/library-text-passes` from main
  47555c86, **merged 2026-12-11**: dice as «1к6 + 3» (238 places in 48 books' sources, 2 963
  with every copy) and a fight's card named «на странице «Стол», с кнопкой «Начать бой»» (178
  steps in 54 books); `scripts/campaign-text/table_words.py` on `copies.py`; the standard, the
  audit (`dice-latin`, `fight-card-page`), `apply.py` and `fix_terms.py` hold both. Report
  `reports/LIBRARY_TABLE_WORDS_2026-12-10.md`.
- Part 2, Bards and Druids widely and a Warlock for any age — the owner's answers «без
  ограничений по возрасту» and «Добавить широко» (`reviews/OWNER_LIBRARY_CLASSES_2026-12-10.json`),
  ADR 0113 (proposed), work order `work-orders/LIBRARY_CLASSES_2026-12-10.md`, branch
  `claude/library-classes` on part 1, **merged 2026-12-11**: 42 heroes changed class (13 by
  their trade, 29 by lot from Paladins and Barbarians); Bards in 27 books, Druids in 31; eleven
  books stop calling every hero one of the four base classes. Report
  `reports/LIBRARY_CLASSES_2026-12-10.md`. The owner: deploy everything together at the end.
- Parts 1–3 merged 2026-12-11 after green hosted CI as pull requests 239, 240 and 241 (main
  d68f22fe). On the owner's «Да, выкладывай» and «сделай чтобы ничего не пропало» the Lighthouse
  fixes below (live as `bbfb89e6`, never merged) were merged with main on
  `claude/lighthouse-fixes-main` and published together.
- Part 3, the twelve remaining weak books — work order
  `work-orders/CAMPAIGN_WEAK_BOOKS_2026-12-10.md`, branch `claude/weak-books-2` on part 2, **merged
  2026-12-11**: the 13 weak books of the story critique less Hollowmere (not on the
  shelf), rebuilt in their existing fields as stage B was (2 825 fields), critiqued again by fresh
  critics with a fact-check (average 4,7 → 6,0, confirmed majors 147 → 66, no critical left), then
  three rounds of local fixes (629, 205 and 83 fields), the first two each read by independent
  checkers for claims and new contradictions. The audit's `dm-abbrev` now holds «мастер» against
  «ДМ». Report `reports/CAMPAIGN_WEAK_BOOKS_2026-12-10.md` with the owner's questions (numbers in
  «Турнир под Кедровой Луной», an ending's title, a new death rule, the endings' requirements in
  «Почта Красной Дюны», two scene titles the first round changed) and what is left.

## Request — the DM is «мастер» in the books, 2026-12-09

- Owner: «Да, начинай» to «Начинать проход «ведущий» → «мастер» по библиотеке?»
  (`reviews/OWNER_LIBRARY_MASTER_WORD_2026-12-09.json`); work order
  `work-orders/LIBRARY_MASTER_WORD_2026-12-09.md`.
- Status: branch `claude/library-master-word` from main 36c10e96, pull request 238, **merged
  2026-12-10** on the owner's «Да» to «Сливать запрос 238 в main?» (main 47555c86); not deployed. `scripts/campaign-text/dm_word.py` renames the DM's «ведущий» in the sources and
  every copy (848 places in 52 DM books, 32 505 in 2 188 files), keeps the story's own «ведущий»
  and names the craftsmen who stood as a bare «мастер» beside the DM's text; the audit's
  `dm-word` and `docs/CAMPAIGN_TEXT_STANDARD.md` §1 hold the rule. Completion report
  `reports/LIBRARY_MASTER_WORD_2026-12-09.md` with the kept places, the session's choices and what
  was not checked. Still open: «NdN» dice in seven books' prose, the steps' «на странице стола».

## Lighthouse campaign playtest follow-up, 2026-12-09

The owner requested fixes for the eleven findings in the playtest of published `21c57d4e`, starting with zero-hit-point attacks, isolation of group TVs and late damage confirmations. The corrective work is on `codex/lighthouse-playtest-fixes`, based on `36c10e96f`. That revision adds the previous release record to `21c57d4e`. The playthrough uses the local client, book packs and relay. The owner retains publication and deployment.

The [work order](../work-orders/LIGHTHOUSE_PLAYTEST_2026-12-09.md) records the scope. The [verification report](../reports/LIGHTHOUSE_PLAYTEST_FIXES_2026-12-09.md) records both player roles, TV evidence, automated journeys and limits.

Published on the owner's request on 2026-12-09, from the branch, not from main; merged with main on 2026-12-11 (see the request above). The site serves `bbfb89e6` from the corrective branch, including the updated relay. All eleven scenarios passed on the public site in Chromium and iPad WebKit. The [live verification report](../reports/LIGHTHOUSE_LIVE_2026-12-09.md) includes the public file hashes, browser results and screenshots.

## Request — the playtest's second part, 2026-12-09

- Owner: «дальше по плану» (`reviews/OWNER_TABLE_PLAYTEST_B_2026-12-09.json`). The session read it
  as section B of `reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`, findings 12–28, each as the
  report proposed; work order `work-orders/TABLE_PLAYTEST_FIXES_B_2026-12-09.md`; ADR 0112.
- Status: four pull requests stacked from main 097db17a — 232 `claude/playtest-b-fight` (12, 19,
  25), 233 `claude/playtest-b-evening` (13–17, 23), 234 `claude/playtest-b-screens` (18, 21, 24,
  26), 235 `claude/playtest-b-shelf` (20, 22, 27, 28) — all green on CI and **merged 2026-12-09**
  on the owner's «Да, сливай» (main 81e4a8c9), in order, each pointed at main before its merge.
  The record, pull request 236, merged on «Да, сливай 236» (main 21c57d4e). Completion report
  `reports/PLAYTEST_FIXES_B_2026-12-09.md` with what was checked, what CI found before the merge,
  the session's own choices and what waits for the owner (the books' word «ведущий», the steps'
  «на странице стола»).
- Deployed 2026-12-09 on the owner's «Да» to «Выкладывать main на сайт?»: the client and all 55
  books built from main 21c57d4e (`pnpm run table:library`), static release `21c57d4e` on the site
  (the previous one, `f3b12c8e`, kept beside it); the relay was not touched (no change in
  `apps/relay` since that release). Checked on the site in a clean Chromium and iPad WebKit with
  `LTW_TABLE_BASE_URL` set to the site: the four `tests/table/playtest-b-*.spec.ts` journeys, 26
  of 26 — the fight's damage to a phone over the site's own relay among them — and the five
  journeys of findings 1–11, 26 of 26. Hosted CI on main 21c57d4e was still running at the
  switch; its tree is the one pull request 235 passed, plus documents. Not checked: a real tablet,
  phone or TV. A browser that opened the site before needs a second open for the new build.

## Request — playtest fixes, 2026-12-09

- Owner: «Проверь игровой опыт мастера и игрока как человек…», then «Чини 1–11»
  (`reviews/OWNER_TABLE_PLAYTEST_2026-12-09.json`). The playtest's 28 findings are in
  `reports/PLAYTEST_BROKEN_WHEEL_2026-12-09.md`; work order
  `work-orders/TABLE_PLAYTEST_FIXES_2026-12-09.md`; ADR 0111.
- Status: findings 1–11 fixed in four pull requests — 227 `claude/playtest-phone` (1, 3, 4), 228
  `claude/playtest-fight` (2, 10), 229 `claude/playtest-scene` (5, 6, 9, 11), 230
  `claude/playtest-frame` (8, 7) — all green on CI and **merged 2026-12-09** on the owner's «Да,
  сливай» (main f3b12c8e). Completion report `reports/PLAYTEST_FIXES_2026-12-09.md`.
- Deployed 2026-12-09 on the owner's «Да, выкатывай»: the client and all 55 books built from main
  f3b12c8e (`pnpm run table:library`), static release `f3b12c8e` on the site (the previous one,
  `4ea5747e`, kept beside it); the relay was not touched. Checked on the site in a clean Chromium
  and iPad WebKit: the five `tests/table/playtest-*.spec.ts` journeys with `LTW_TABLE_BASE_URL` set
  to the site, 26 of 26, the phone's damage and pause among them over the site's own relay; the
  DM's book of «Сломанное колесо» opened from the shelf with every picture, and a hero's card of
  that book at 0 hit points shows «Без сознания» and rises with 1. Not checked: a real tablet,
  phone or TV. A browser that opened the site before needs a second open for the new build.
- Findings 12–28: see the request above («дальше по плану»).

## Request — a scene as a script, 2026-12-06

- Owner: the DM's book does not say where to read a person's description, what they say, when a
  talk starts; «не понимаешь как сценарно вести кампанию». Answers «Сценарий по шагам», «Сначала
  образец» (`reviews/OWNER_SCENE_SCRIPT_2026-12-06.json`, ADR 0110).
- Status: sample on `claude/book-scene-steps` from main: evening one of the lighthouse (opening and
  three scenes) as numbered steps in the book. The owner then accepted the format and chose all
  four additions (played marks, «по ситуации», «Спросили о другом», the step the table is on),
  built on the same branch (PR 211). Every evening of the lighthouse on
  `claude/book-steps-lighthouse`, stacked on it (report `reports/SCENE_SCRIPT_LIGHTHOUSE_2026-12-06.md`).
  Next: the other books in batches, each its own pull request. Merging and deploying stay the owner's.

## Request — comfort at the table, 2026-12-03

- Owner: «да и подготовь следующие этапы для комфортной игры», then «1,2,3,4,5,6»
  (`reviews/OWNER_TABLE_COMFORT_2026-12-03.json`): offline Stages 1730 a class reaches an open
  phone, 1740 the table saved to the server at an evening's end, 1750 the phones' diaries
  gathered, 1760 the fights counted for the table's heroes, 1770 the Druid's beast forms, 1780 the
  one-evening book brought to the others' level. Items 7–10 are not authorized. Merging and
  deploying stay the owner's.
- Status: Stage 1730 done on `claude/offline-1730-class-told` from main (ADR 0107 §5, report
  `reports/OFFLINE_1730_COMPLETION.md`); Stage 1740 on `claude/offline-1740-autosave`, stacked on
  it (ADR 0109 §5, report `reports/OFFLINE_1740_COMPLETION.md`); Stage 1750 on
  `claude/offline-1750-phone-diaries`, stacked on it (ADR 0106 §7, report
  `reports/OFFLINE_1750_COMPLETION.md`); Stage 1760 on `claude/offline-1760-fights-recounted`,
  stacked on it (ADR 0104 amended, report `reports/OFFLINE_1760_COMPLETION.md`); Stage 1770 on
  `claude/offline-1770-beast-forms`, stacked on it (ADR 0108 §3, report
  `reports/OFFLINE_1770_COMPLETION.md`); Stage 1780 on `claude/offline-1780-book-look`, stacked
  on it (report `reports/OFFLINE_1780_COMPLETION.md`: `broken-wheel`'s own look and a critic's
  reading). Merged on the owner's «Да, слить и выложить» (PRs 204–209, main `a786dfa3`, each with CI
  green; 209's first runs were cancelled by GitHub and run again) and deployed the same evening:
  the static release `/opt/ltw-table/releases/a786dfa3` with the library built again, and the
  relay's source (`src.bak-20261203-comfort` kept); its compose file and tables folder unchanged.
  Item 7 done after it on his «Да, делай 7»: every journey run against the live site in Chromium
  and in WebKit as an iPad — 232 passed, 9 skipped, 9 failed, all nine expectations of the
  journeys' own build (a shelf of one or two books where the site has 54; a phone «without the
  book» where the site ships it), none a fault of the product. The tables the journeys put on the
  server were removed after.

## Request — campaign texts, stage A (local fixes) and stage B (six weakest books), 2026-12-03

- Owner: «Local fixes, then 6 weakest» (`reviews/OWNER_CAMPAIGN_TEXT_STAGES_AB_2026-12-03.json`);
  work order `work-orders/CAMPAIGN_TEXT_FIXES_AB_2026-12-03.md`.
- Status: stage A (`claude/campaign-local-fixes`, #202) and stage B (`claude/campaign-weak-books`,
  #203) merged on the owner's «Merge both»; not deployed. Report `reports/CAMPAIGN_TEXT_FIXES_AB_2026-12-03.md` with the six
  books' scores before and after a fresh critique. The other 13 weak books and stages C and D wait
  for the owner.

## Request — five more stages before the merge, 2026-12-03

- Owner: «продолжить этапы, потом сливаем и выкладываем», «3–7», «Новая короткая книга»
  (`reviews/OWNER_TABLE_MORE_STAGES_2026-12-03.json`): offline Stages 1680 a class chosen at the
  table, 1690 the spellcasters' comforts, 1700 journeys for the four casting classes, 1710 the
  table kept by a code on the relay, 1720 a one-evening book; then the merge and the deployment.
  Items 8 and 9 are not authorized.
- Status: Stage 1680 done on `claude/offline-1680-class-at-table`, stacked on 1670's (ADR 0107,
  report `reports/OFFLINE_1680_COMPLETION.md`); Stage 1690 on `claude/offline-1690-casters`,
  stacked on it (ADR 0108, report `reports/OFFLINE_1690_COMPLETION.md`; the Druid's beast forms
  left out); Stage 1700 on `claude/offline-1700-class-journeys`, stacked on it (report
  `reports/OFFLINE_1700_COMPLETION.md`: journeys for the four casting classes); Stage 1710 on
  `claude/offline-1710-table-by-code`, stacked on it (ADR 0109, report
  `reports/OFFLINE_1710_COMPLETION.md`; the relay keeps tables' ciphertext); Stage 1720 on
  `claude/offline-1720-one-evening`, stacked on it (report `reports/OFFLINE_1720_COMPLETION.md`:
  `broken-wheel`, «Ночь в «Сломанном колесе»», the library's 54th book, for one evening). Merged on the owner's «Да» with PRs 191 and 192 below (PRs 191, 192, 195–198, 200; main
  `40b3edda`, each with CI green) and deployed the same morning: the static release
  `/opt/ltw-table/releases/40b3edda` with the library built again (54 books), and the relay's
  `hub.ts`, `server.ts`, `main.ts`, `tables.ts` with its compose file (`RELAY_TABLES`, the folder
  `/opt/ltw-relay/tables` owned by uid 1000; the old source kept as `src.bak-20261203-tables` and
  `compose.yaml.bak-20261203`). Live: 54 books on the shelf, «Ночь в «Сломанном колесе»» opens as
  the DM's book and a Bard's card, `#check` says all three screens will do, and 19 journeys of the
  new stages passed against the site — a table put under a code and taken back on another device
  among them (its test table removed from the server after).

## Request — what a device tells of an evening, 2026-12-03

- Owner: «предложи следущие этапы улучшений…» and, of the nine the session proposed, «Делай 1 и 2»
  (`reviews/OWNER_TABLE_DIARY_CHECK_2026-12-03.json`): offline Stage 1660, the evening's diary,
  and offline Stage 1670, a page that checks a device. Items 3–9 are not authorized. Merging and
  deploying stay the owner's.
- Status: Stage 1660 done on `claude/offline-1660-evening-log` from main (ADR 0106, report
  `reports/OFFLINE_1660_COMPLETION.md`); Stage 1670 done on `claude/offline-1670-device-check`,
  stacked on it (report `reports/OFFLINE_1670_COMPLETION.md`). Merged (PRs 191, 192) and deployed with release `40b3edda` — see the request above.

## Request — campaign texts after the critique, stages 1–3, 2026-12-03

- Owner: «начни с 1-3 подряд» (`reviews/OWNER_CAMPAIGN_TEXT_STAGES_2026-12-03.json`), answering the
  session's six stages; work order `work-orders/CAMPAIGN_TEXT_FIXES_2026-12-03.md`.
- Status: merged on «Merge all three» (main 475ec355), not deployed: stage 1 the rehearsed routes of all 53
  books (#193, `claude/campaign-routes`, audit checks in `scripts/campaign-text/routes.py`), stage 2
  early secrets in six books (#194, `claude/campaign-leaks`), stage 3 the critics' language findings
  and the read-aloud direction check (`claude/campaign-language`). Report
  `reports/CAMPAIGN_TEXT_FIXES_2026-12-03.md`. Stages 4–6 wait for the owner.

## Request — critics over the campaigns' stories, 2026-11-30

- Owner: «задача - запустить критиков для анализа сюжетов, сюжетный поворотов, описаний, диалогов,
  развилок всех кампаний проекта», then «Fix the nine» (`reviews/OWNER_CAMPAIGN_CRITICS_2026-11-30.json`).
  Analysis of all 55 books, then the nine critical findings fixed in the texts; the rest of the
  report's plan is not authorized.
- Status: merged on the owner's «Надо. Давай» and «Сливай и выкладывай» (PR 188, main `e31497ad`,
  CI 4/4) and deployed 2026-12-03 on his answer «Весь main»: static release
  `/opt/ltw-table/releases/e31497ad`. Another session had put main `60159ec4` and the relay's
  current source on the VPS minutes earlier; this release differs from it in seven books'
  `book.json` and `packs/index.json` only, so the relay was not touched. Live: 53 books on the
  shelf, the repaired texts in the seven books, no console errors. Report
  `reports/CAMPAIGN_STORY_CRITIQUE_2026-11-30.md` (scores, the library's repetitions, the plan, a
  page per book under `reports/evidence/campaign-story-critique-2026-11-30/`). The nine findings
  are fixed in eight books (basalt-bloom, dragon-retirement, copper-canyon, museum-midnight,
  quiet-exchange, room-608, strike-fund, Ravenford); each repair was read again by an independent
  reader. New tool `scripts/campaign-text/spread.py`: since the studio's builders left, it is how
  a text changes in the source and in every copy the table reads.

## Request — queue 3, the game inside the books, 2026-12-02

- Owner: «приступаем к очереди 3» and four answers (`reviews/OWNER_TABLE_QUEUE_3_2026-12-02.json`):
  new classes beyond the four; fights medium with a hard final; heroes start at level 3 and grow by
  milestones; never a table of two — the least is three, two men and a woman. The one-evening
  adventure is not authorized. Merging and deploying stay the owner's.
- Order of work (the session's): 1630 who plays; 1631 the heroes' builds within the four classes;
  1632–1639 one new class each (barbarian, monk, paladin, ranger, bard, druid, sorcerer, warlock);
  1640 the fights; 1650 the levels.
- Status: Stages 1600–1620 merged (main, PRs 172–174). Stage 1630 done on
  `claude/offline-1630-hero-builds` (PR 175, ADR 0101, report
  `reports/OFFLINE_1630_COMPLETION.md`). Stage 1631 done on `claude/offline-1631-builds`, stacked on
  it (PR 176, ADR 0102, report `reports/OFFLINE_1631_COMPLETION.md`). The owner then answered:
  the new classes go into all 53 books, all eight of them, and the levels and the fights come
  first. Stage 1650 done on `claude/offline-1650-levels`, stacked on 1631's (ADR 0103, report
  `reports/OFFLINE_1650_COMPLETION.md`, PR 177). A fault of Stage 1630 found on the way — a fight
  seated the heroes the book wrote it with, not the ones at the table — is mended on
  `claude/offline-1630-seats` (PR 178). Stage 1640 done on `claude/offline-1640-fights`, stacked on
  1650's with the mend merged in (ADR 0104, report `reports/OFFLINE_1640_COMPLETION.md`, PR 179).
  PRs 176, 177 and 178 merged on the owner's «да». The classes: Stage 1632, the Barbarian, done on
  `claude/offline-1632-barbarian`, stacked on 1640's (ADR 0105, report
  `reports/OFFLINE_1632_COMPLETION.md`, PR 180); Stage 1633, the Monk, done on
  `claude/offline-1633-monk` (report `reports/OFFLINE_1633_COMPLETION.md`, PR 181); Stage 1634,
  the Paladin, done on `claude/offline-1634-paladin`, stacked on it (report
  `reports/OFFLINE_1634_COMPLETION.md`, PR 182); Stage 1635, the Ranger, done on
  `claude/offline-1635-ranger`, stacked on it (report `reports/OFFLINE_1635_COMPLETION.md`, PR
  183); Stage 1636, the Bard, done on `claude/offline-1636-bard`, stacked on it (report
  `reports/OFFLINE_1636_COMPLETION.md`, PR 184); Stage 1637, the Druid, done on
  `claude/offline-1637-druid`, stacked on it (report `reports/OFFLINE_1637_COMPLETION.md`, PR
  185); Stage 1638, the Sorcerer, done on `claude/offline-1638-sorcerer`, stacked on it (report
  `reports/OFFLINE_1638_COMPLETION.md`, PR 186); Stage 1639, the Warlock, done on
  `claude/offline-1639-warlock`, stacked on it (report `reports/OFFLINE_1639_COMPLETION.md`, PR
  187): all eight classes are written. PRs 182–187 merged bottom-up on the owner's «Да, слить»
  (main `60159ec4`, each with CI green; PR 187 after its journeys' limit on GitHub was raised from
  15 to 25 minutes — its first run stopped at the limit with none failed). Deployed on his «Да»
  in the night to 2026-12-03: the static release `/opt/ltw-table/releases/60159ec4` with the library built
  again, and the relay's `hub.ts` and `server.ts` (the old source kept beside it as
  `src.bak-20261202-classes`). This deploy carries everything merged since release `8d9c90eb`:
  queue 1 (Stages 1550–1590), queue 2 (1600–1620) and queue 3 (1630–1650 with the eight
  classes). Checked on the live site: 53 books on the shelf, the cards of a Paladin, a Bard, a
  Druid, a Sorcerer and a Warlock open from the library with no console error, and 23 journeys
  passed against it — a player's roll reaching the TV through the new relay among them.

## Request — older TVs and iOS 15, 2026-12-02

- Owner: «следующий этап?» (`reviews/OWNER_TABLE_OLDER_SCREENS_2026-12-02.json`): offline Stage
  1620, finding 16, the last of queue 2 — the card, the shelf and the TV open in Safari 15.4 and
  Chromium 94; the DM's book is led on a current browser. Queue 3 and finding 17 are not
  authorized. Merging and deploying stay the owner's.
- Status: Stage 1620 done on `claude/offline-1620-older-screens`, stacked on
  `claude/offline-1610-evening-for-players` (ADR 0100, report
  `reports/OFFLINE_1620_COMPLETION.md`). Not run on a real old engine. Merged (PR 174) and
  deployed with release `60159ec4`.

## Request — the players' start and end of an evening, 2026-12-02

- Owner: «Да, слить и дальше» to «Слить #172 и перейти к этапу 1610?»
  (`reviews/OWNER_TABLE_PLAYERS_EVENING_2026-12-02.json`): offline Stage 1610, finding 15 — the
  table is told «в прошлый раз», an evening's end and the story's end on the TV, and the journal
  prints as a chronicle. Stage 1620, queue 3 and finding 17 are not authorized. Merging and
  deploying stay the owner's.
- Status: Stage 1610 done on `claude/offline-1610-evening-for-players`, stacked on
  `claude/offline-1600-groups` (ADR 0099, report `reports/OFFLINE_1610_COMPLETION.md`). Merged
  (PR 173) and deployed with release `60159ec4`.

## Request — several groups for one book, 2026-12-02

- Owner: «Да, слить и выложить» for queue 1, then «давай не выкладывай, а приступай к следующему
  этапу» (`reviews/OWNER_TABLE_BETWEEN_EVENINGS_2026-12-02.json`): the merge stands, the
  deployment is called off, and the next stage begins — offline 1600, several groups of players for
  one book (finding 13), the first of queue 2. Stages 1610 and 1620, queue 3 and finding 17 are
  not authorized. Merging and deploying stay the owner's.
- Status: Stage 1600 done on `claude/offline-1600-groups` from main fb2fdd63 (ADR 0098, report
  `reports/OFFLINE_1600_COMPLETION.md`). Merged (PR 172) and deployed with release `60159ec4`.

## Request — at the table (queue 1), 2026-12-02

- Owner: «Да, и предложи дальнейшие этапы», then «Да» to queue 1
  (`reviews/OWNER_TABLE_AT_THE_TABLE_2026-12-02.json`): five stages, each its own pull request
  stacked on the one before — offline 1550 a card says whose turn it is (finding 8), 1560 a
  shorter card (9), 1570 the DM hands a player things and asks a phone for a roll (10), 1580 a rest
  for all, damage to several, a hero's saving throw (11), 1590 handing the heroes out (12). Queues
  2 and 3 and finding 17 are not authorized. Merging and deploying stay the owner's.
- Status: Stages 1550–1590 done, each on its own branch stacked on the one before
  (`claude/offline-1550-your-turn`, `claude/offline-1560-shorter-card`,
  `claude/offline-1570-hand-to-a-player`, `claude/offline-1580-rest-area-saves`,
  `claude/offline-1590-handing-heroes-out`); ADRs 0095–0097; reports
  `reports/OFFLINE_1550_COMPLETION.md` … `reports/OFFLINE_1590_COMPLETION.md` (the last holds the
  stack's validation and the layout audit). Merged 2026-12-02 on the owner's «Да, слить и
  выложить» as PRs 167–171 (main fb2fdd63); the deployment was called off by his next word, so the
  VPS stayed on release 8d9c90eb. Deployed with release `60159ec4` and the relay's `hub.ts` and
  `server.ts` (the route `tell`, a status's `device`) — see queue 3 above.

## Request — the second readiness pass, 2026-12-02

- Owner: «Давай может еще хорошенько подумаем, чего нам не хватает для комфортной игры», then
  «Делай 5, 6, 7, 14» (`reviews/OWNER_TABLE_SECOND_PASS_2026-12-02.json`, which lists all seventeen
  findings): four stages, each its own pull request stacked on the one before — offline 1510 a
  fight stands on its own scene, 1520 the book shows what its pack already says, 1530 reading
  ahead is not playing, 1540 saving from the book, copies on the device and a word about an
  update. The other findings are not authorized. Merging and deploying stay the owner's.
- Status: Stages 1510–1540 merged on the owner's «Да, слить и выложить» as PRs 162–165 in order
  (main `8d9c90eb`, each with CI green) and deployed the same day: the static release
  `/opt/ltw-table/releases/8d9c90eb` with the library built again; the relay untouched. ADRs 0093
  and 0094; reports `reports/OFFLINE_1510_COMPLETION.md` … `reports/OFFLINE_1540_COMPLETION.md`
  (the last holds the stack's validation, the layout audit and the deploy). Left of the seventeen
  findings, none authorized: 1–4, 8–13, 15–17.

## Request — the rest of the weak places, 2026-12-02

- Owner: «продолжаем работать над списком "Что мешает игре"»
  (`reviews/OWNER_TABLE_WEAK_PLACES_2026-12-02.json`): the six weak places left by the readiness
  check, each its own stage and pull request — offline 1450 the age on the shelf, 1460 mistakes in
  a fight, 1470 spells for clerics and wizards, 1480 «Как играть» for newcomers, 1490 the hero's
  name and the level from the DM, 1500 the TV on another device. New campaign content (a
  one-evening adventure, a party of two) is put to the owner, not started. Merging and deploying
  stay the owner's.
- Status: Stages 1450–1500 merged on the owner's «Да, слить и выложить» as PRs 155–160 in order
  (main `2a368d8f`, each with CI green) and deployed the same day: the static release
  `/opt/ltw-table/releases/2a368d8f` and the relay's `hub.ts` and `server.ts` (routes `table`, `tv`,
  `screen`). ADRs 0089–0092; reports `reports/OFFLINE_1450_COMPLETION.md` …
  `reports/OFFLINE_1500_COMPLETION.md` (the last holds the stack's validation and the deploy). Left
  of the list: the new campaign content put to the owner — a one-evening adventure for newcomers
  and editions for a party of two.

## Request — the evening holds, 2026-12-02

- Owner: a check that the table is ready for comfortable offline play with family and friends, then
  «Да, делай 1, 2, 3, 10» to the first four of ten weak places
  (`reviews/OWNER_TABLE_EVENING_HOLDS_2026-12-02.json`): offline 1440 — a book that does not open
  says why and is kept when the DM opens it, the DM keeps the hit points of a hero with no phone,
  the table's book keeps a copy of each hero's state (ADR 0088), the fight's slip on a narrow screen.
  One pull request. Merging and deploying (the client and the relay's `hub.ts`, `server.ts`) stay
  the owner's. Not authorized: spells for casters, a newcomer's way in and short adventures, the
  age rating on the shelf, undo in a fight, hero creation, a TV on another device.
- Status: Stage 1440 merged on the owner's «Да, слить и выложить» as PR 153 (main `7cbcf9f9`, CI
  green) and deployed the same day: the static release `/opt/ltw-table/releases/7cbcf9f9` and the
  relay's `hub.ts` and `server.ts`. Work order `work-orders/OFFLINE_1440.md`, report
  `reports/OFFLINE_1440_COMPLETION.md` (its last section is the deploy).

## Request — three more stages for the table, 2026-12-02

- Owner: «дальше что по плану?», «выполняй 1-3» (`reviews/OWNER_TABLE_THREE_MORE_2026-12-02.json`):
  offline 1410 (the SRD subclass on the card, ADR 0085), 1420 (the path through the evenings, ADR
  0086), 1430 (printing to paper, ADR 0087), each its own pull request. Merging and deploying stay
  the owner's.
- Status: Stage 1410 PR 149, Stage 1420 PR 150 (stacked on 149); Stage 1430 on
  `claude/offline-1430-print` stacked on 1420, report `reports/OFFLINE_1430_COMPLETION.md`.

## Request — four more stages for the table, 2026-12-01

- Owner: «в планаз было еще что-то? для игрока или мастера», «Следующий этап» and his choice of all
  four (`reviews/OWNER_TABLE_NEXT_STAGES_2026-12-01.json`): offline 1370 (search and notes, ADR
  0081), 1380 (log, last time, pace), 1390 (night page, type, TV sound), 1400 (the DM's conditions
  on the phone), each its own pull request. PR 143 merged (main 590336da) and deployed with the
  relay before them.
- Status: PRs 144–148 (with the fix PR 147) merged as main 6fb4d031 and deployed 2026-12-02 with the
  relay's new routes; live-checked.

## Request — belongings, conditions and the pause, 2026-12-01

- Owner: «продолжаем», then «И то и другое» (`reviews/OWNER_TABLE_COMFORT_NEXT_2026-12-01.json`):
  PR 142 merged (main 63ec95fc) and deployed; then Stage 1360. ADR 0080, work order
  `work-orders/OFFLINE_1360.md`.
- Status: Stage 1360 on `claude/offline-1360-table-comfort`, report
  `reports/OFFLINE_1360_COMPLETION.md`. Merging and deploying (the client and the relay's new
  route) stay the owner's.

## Request — the hero's card at the table, 2026-12-01

- Owner: «Что мы еще не учли для комфортной игры?», then «Делать сейчас» to the session's first
  group (`reviews/OWNER_TABLE_COMFORT_2026-12-01.json`). ADR 0079, work order
  `work-orders/OFFLINE_1350.md`.
- Status: Stage 1350 on `claude/offline-1350-player-comfort`, report
  `reports/OFFLINE_1350_COMPLETION.md`. Merging and deploying (the static client only) stay the
  owner's.

## Request — the fight at the table, 2026-12-01

- Owner: «Проверь, текущая версия с книжным интерфейсом имеет проработанную боевку?», then
  «Делать сейчас» and his answers in a question card («Книга подсказывает», «С телефонов игроков»,
  all four additions) (`reviews/OWNER_TABLE_FIGHT_2026-12-01.json`). ADR 0078, work order
  `work-orders/OFFLINE_1340.md`.
- Status: Stage 1340 on `claude/offline-1340-fight`, report `reports/OFFLINE_1340_COMPLETION.md`.
  Merging, deploying the client and the relay (it gains `POST …/status`) stay the owner's.

## Current request — the offline table, 2026-11-29

- Owner, in one working session: «Цель проекта меняется. Убираем все элементы, которые относятся
  онлайн режиму. Оставляем только оффлайн возможность игры.» — the project becomes the DM's book
  (the whole campaign; the interface is the book; its design the session's to propose), the TV as
  the DM's second screen, dice for the DM and for everyone on the TV, and the player's card with
  dice; «Сделай демо для мастера и игрока.» (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`).
  Program `docs/OFFLINE_TABLE_PLAN.md` (Stages 1200–1290), ADR 0076 (accepted 2026-11-29).
- Authorized: Stages 1200–1260. Stage 1200 (the plan, the ADR, the demo) ended with the owner's
  look; then «Приступай к интеграции в проект» and his answers to §11 (record `integration`): the
  local client `apps/table` beside the online product, Stages 1210–1260 back to back, each its own
  pull request, documents `work-orders/OFFLINE_<stage>.md` and `reports/OFFLINE_<stage>_COMPLETION.md`
  (another program uses `STAGE_1200`/`STAGE_1210`). Removing the online product (1270) and later
  stages wait for his word; merging, deployment and switching off the VPS stay his.
- Status 2026-11-29: Stage 1200 done (`claude/brave-lovelace-m57zme`, the demo's corrections on
  `claude/offline-table-astra-dice-all`, page https://claude.ai/artifact/Uw9UDiSFZbdgq87J8vb1Hg);
  Stage 1210 (the frame: `packages/dice`, `packages/sound`, `apps/table`, book packs, offline) on
  `claude/offline-1210-frame`, report `reports/OFFLINE_1210_COMPLETION.md`; Stage 1220 (every library
  book a pack, all 2,985 spreads walked) on `claude/offline-1220-books`; Stage 1230 (LTW DM's
  external screen shows the book's TV) on `claude/offline-1230-tv`; Stage 1240 (fair dice tested, limits,
  the table's roll on the TV) on `claude/offline-1240-dice`; Stage 1250 (the fight; all 175 fights
  walked) on `claude/offline-1250-fight`; Stage 1260 (the hero by QR code carrying the sheet; all 227
  heroes opened) on `claude/offline-1260-player`. Stages 1210-1260 done.
- Owner 2026-11-29: «Делай слияние. Удаляй онлайн части. Приступай к этапу 1280. И сделай
  адаптивную веб-версию для всех экранов чтобы не зависеть от приложений, если что-то пойдет не
  так.», and to the question about the studio's scripts: "Remove everything" (record `removal`).
  PRs 115–121 merged (main `194ca2ae`). Authorized: Stage 1270 (remove the online product, the
  studio's scripts with it; the 53 books stay as data and keep turning into packs), Stage 1280 (the
  native apps as offline shells with the bundled client) and the responsive web version for every
  screen (phone, tablet, laptop, TV) as the fallback without the apps; each its own pull request.
  Deployment, hosting the web version and switching off the VPS stay the owner's.
- Status: Stage 1270 on `claude/offline-1270-remove-online` (PR 122, `reports/OFFLINE_1270_COMPLETION.md`);
  Stage 1280 on `claude/offline-1280-native` (PR 123, stacked, `reports/OFFLINE_1280_COMPLETION.md`);
  the web version on every screen on `claude/offline-web-every-screen` (stacked,
  `reports/OFFLINE_WEB_COMPLETION.md`). All three merged on the owner's «Yes, merge all» (main
  `7ab7cf6c`). Stage 1290 («выполняй весь этап 1290») on `claude/offline-1290-closing`
  (`reports/OFFLINE_1290_COMPLETION.md`, the program's report `reports/OFFLINE_TABLE_PROGRAM.md`):
  painted controls for all 53 books, every book
  walked, release builds, `docs/OFFLINE_RELEASE.md`, `docs/OFFLINE_EVENING_RU.md`. Open: the owner's
  evening at a real table, uploads, hosting, the VPS.

## Request — the whole interface as a book, 2026-11-23

- Owner, in one working session: «Задача - сделать план для преобразования всего интерфейса проекта
  в книгу. Чтобы все шло через книжный интерфейс.»; three choices in a question card («Заменять
  сразу», «Сначала демо всех книг», «Полностью как рукопись»); then «Да, открываем. Для генераций
  красивых книжных ассетов интерфейса обращаемся к Codex CLI.»
  (`reviews/OWNER_BOOK_INTERFACE_2026-11-23.json`). Program `docs/BOOK_INTERFACE_PLAN.md` (Stages
  1000–1140, ADR 0075), the acceptance map `docs/BOOK_INTERFACE_MAP.md`.
- Authorized: Stages 1000–1140. The demo (Stage 1010) was accepted with «Принимаю, дальше»; the
  stages follow one another, each on its own branch and pull request stacked on the one before.
  Merging, deployment and the rehearsal on the owner's tablet before Stage 1030 is deployed stay
  the owner's.
- Status 2026-11-23: Stages 1000–1140 implemented, pull requests 78–81 and 84–94 stacked in order;
  the closing report `reports/STAGE_1140_COMPLETION.md` holds the acceptance table, what each
  stage left and the order to merge.
- Merged 2026-11-24 on the owner's «делаем слияние» and «Yes, merge when green»: pull requests
  78–94 in order (83, the campaign texts, among them), `main` at `644e35ed`; CI on that commit
  green (Chromium, iPad, WebKit); locally typecheck, lint, format, context budget and 5,125 unit
  tests pass.
- Deployed to the VPS on 2026-11-24 on the owner's «Выкатывай», without the rehearsal on his
  tablet (his choice): git bundle `850cfcd1..644e35ed`, tag `644e35ed0168` (previous
  `850cfcd1b7d9`), protected dump `ltw-predeploy-20261124T063249Z.dump`, no new migration; every
  service healthy, `readyz` 200, no errors in the server's log; the site's bundle holds the shelf
  and the desk, and the product's book materials (`/book-materials/ltw/…`) are served. Looked at
  signed in, in the owner's browser: a campaign opens as the DM's book with its bookmarks, and
  "My campaigns" is the shelf of bound books. Pull request 95 (merged after 644e35ed) is not in
  this deployment.

## Request — the DM's book, 2026-11-22

- Owner, in one working session: the brief of a book as the DM's screen; «Да, развиваем» to the
  demo; «мне для всех компаний книжный формат нужен … 55 кампаний» to a plan that began with one
  campaign; «Да, открываем» to Stages 900–930 for all 55; four choices in a question card
  (`reviews/OWNER_DM_BOOK_2026-11-22.json`). Program `docs/DM_BOOK_PLAN.md` (Stages 900–950, ADR
  0074, one section a stage).
- Authorized: Stages 900–930, without stops between them, each on its own branch and pull request
  stacked on the one before, the usual checks and a report a stage, a report to the owner at the
  end of 930. Not authorized: Stage 940 (a trial at a real table) and Stage 950 (enrichment: paid
  text, generated pictures, the owner's reading). Merging and deployment stay the owner's.
- Before the program, at the owner's choice: the editorial work of 2026-11-22 that another
  session left uncommitted is on `claude/campaign-editorial-2026-11-22`, pull request 72, as it
  was, with the checks run on it (one unit test times out under full-suite load; named there).
- Stage 900 (documents only) is implemented: `work-orders/STAGE_900.md`,
  `reports/STAGE_900_COMPLETION.md`, pull request 73.
- Stage 910 (the book's data) is implemented: `work-orders/STAGE_910.md`,
  `reports/STAGE_910_COMPLETION.md`, ADR 0074 §2. Every one of the 53 has
  `fixtures/campaign-library/<id>/book.json`, a document beside its packages (the package
  contract is untouched); the two built-in adventures have theirs, closed until the owner has read
  them.
- Stage 920 (the book to read) is implemented: `work-orders/STAGE_920.md`,
  `reports/STAGE_920_COMPLETION.md`, ADR 0074 §3. The DM opens the campaign's book from the dock:
  the spread, cards, bookmarks, the path, the ribbon kept by the server (migration 0049). It reads
  only.
- Stage 930 (play from the book) is implemented: `work-orders/STAGE_930.md`,
  `reports/STAGE_930_COMPLETION.md`, ADR 0074 §4. A roll is asked from its card, a prepared fight
  started, a handout given, the picture cast to the table's screen — each through what the
  product already had.
- Status: merged and deployed on 2026-11-22 on the owner's word («сливай, выкатывай»). Pull
  requests 72–76 merged in order as `main` 850cfcd1, whose tree is the stack's tip 57716533 — the
  commit CI passed in full (8 of 8). Pull request 73 (documents only) was merged while the
  rerun of one journeys shard was still going: its two red runs were a WebKit journey on the
  hosted runner and the shard's 25-minute limit with no journey failed. On the way CI found and
  the session fixed: the library journey's count (15 → 53 campaigns, from the editorial work); a
  fixture test's five-second limit; the More list of the dock, too short for the DM's
  seventeenth tool; ESLint out of memory on the hosted runner — `pnpm run lint` now runs in five
  parts (`scripts/lint-parts.ts`).
- Deployed to the VPS on 2026-11-22: git bundle `28869cab..850cfcd1`, tag `850cfcd1b7d9`
  (previous `28869cab3a7a`), protected dump `ltw-predeploy-20261122T223028Z.dump`, migration 0049
  (`ltw_dm_book_places`, additive) applied at start; every service healthy, `readyz` 200, no
  errors in the logs; the site serves the bundle of this commit (the book's code and words are in
  it), `…/dm/book` answers 401 without a sign-in, the image holds the 53 books and both built-in
  ones. Looked at signed in, in the owner's browser: the hub lists the library's 53 campaigns;
  the owner's three campaigns there are built-in adventures, whose books are closed until he has
  read them, so no Book button shows in them — as built. A library campaign's book was not
  opened on the live site: that needs a campaign started there, which is the owner's to do.
- After the merge, CI on the record's own pull request (77) found one more of the same kind: a
  journey waited for "Players" on the dock itself, where — with the Book — it may wait under
  More. Seventeen such lines in nine journeys now look for it among the dock's tools
  (`tests/e2e/support/shell.ts` says why). Tests only; nothing to deploy.
- Still the owner's: reading the two built-in books (Ravenford's pages are in
  `reports/STAGE_910_COMPLETION.md`); Stages 940 and 950.

## Request — full-screen sections, 2026-11-21

- Owner: «нажатие на панели, где сцена, места, журнал и так далее, все эти разделы должны быть
  полноэкранными с возможностью закрытия. Размести на каждом экране все внутренние элементы так,
  чтобы все было под рукой, на виду, функционально, интуитивно понятно и минимум скроллинга.»
- Scope and limits: `work-orders/FULLSCREEN_SECTIONS_2026-11-21.md`. Client only: the sheet's
  frame (`styles/sheet.css`), each section's layout (`styles/sheet-layouts.css`), the Journal's
  panes and its find-and-kind filter, a journey of its own (`tests/e2e/section-screens.spec.ts`).
- Status: merged and deployed on 2026-11-22 on the owner's word («Да зафиксируй все и выкати»,
  then «Проверь и выкати»). PR 69 merged on green CI as `main` 28869cab (its tree is the tested
  commit 3c885650). CI's third journeys shard first ran out of its 25 minutes on a slow runner
  with no journey failed (135 of 137 run) and passed when run again; the iPad and WebKit
  journeys ran there for the first time. Checked locally before: format, lint, typecheck,
  context budget, unit 4864; the Chromium journeys 379 of 380 (the one red,
  `party-known.spec.ts:48`, ran its worker out of memory on `main` too; its cause, a page that
  read without end, is fixed on `claude/known-read-storm`, not merged); every section looked at
  and measured at 1920, 1440, 1280, 1024, 768, 390 and 320 px and at 844×390, in English and in
  Russian, and through the layout audit.
- Deployed to the VPS on 2026-11-22: git bundle `1df18e1d..28869cab`, tag `28869cab3a7a`
  (previous `1df18e1dc0e3`), protected dump `ltw-predeploy-20261122T075406Z.dump`, no
  migrations; every service healthy, `readyz` 200, no errors in the logs, the site serves the
  bundle built from the same commit and its sign-in page opens. Not checked signed in on the
  live site (that needs the owner's sign-in); the Players and Table screen sections were not
  looked at by eye.
- Remaining scroll of a section's body at 1440×900 / 1024×768, DM: Party 723 / 1525 px, Session
  527 / 890 px, Dice 0 / 210 px, Time 0 / 39 px; every other section 0 (Places and the Journal
  scroll inside their panes). Before, at 1440×900: Party 3118, Session 2115, Journal 2167, Dice
  914, Places 709 px in a 347 px window.
- The owner decided, 2026-11-22: Party and Session stay as laid out (one tool open at a time, the
  only way to one screen there, was offered and declined).

## Request — the library's fifteen campaigns, their figures and world maps, 2026-11-17

- Owner: «давай запустим генерацию картинок для компаний, которые в этом нуждаются», then «нужны
  карты мира для кампаний», «сливай PR и выкачивай» and «собери проект в кучу чтобы он был
  цельным … мне нужен готовый продукт!».
- Done: PR 62 (name plates under tilted-board figures, no ring), PR 63 (figures turn to face the
  nearest opponent), PR 64 (the seven reworked collection-2026 campaigns' art, 56 hero figures and
  27 battle maps; the library now has fifteen campaigns; report
  `reports/COLLECTION_2026_ART_2026-11-17.md`), PR 65 (world maps and routes for the library;
  report `reports/WORLD_MAPS_2026-11-17.md`), PR 66 (vite/vitest dev advisories; the CI journeys'
  browser install gets its own time limit). All merged on green CI; `main` 20591cd9 green in CI
  and locally (unit 4861, integration 410).
- Deployed to the VPS on 2026-11-18: git bundle `8fabf738..20591cd9`, tag `20591cd92ef6`
  (previous `8fabf7386b55`), protected dump `ltw-predeploy-20261118T080331Z.dump`; every service
  healthy, `readyz` 200, no errors in the logs, the image holds the fifteen library campaigns and
  the site serves the bundle built from the same commit. Not checked signed in on the live site
  (that needs the owner's sign-in). Next, the owner's: the family playtest and the v1.0 tag.

## Current request — ideas from other tables, 2026-11-16

- Owner: «приступай к реализации этих улучшений. все что возможно сделай в облаке, доступ к github у
  тебя есть.» — typed in a working session after a list of ten ideas borrowed from other D&D tools
  was shown, and relayed to the cloud session that does the work
  (`reviews/OWNER_TABLE_IDEAS_2026-11-16.json`). Program `docs/TABLE_IDEAS_PLAN.md` (Stages
  800–890, ADR 0073, one section a stage).
- Status: the plan is PR 48 (draft), stacked on `claude/stage-799-package-close`. The stages
  follow it without asking to start each (the standing word of 2026-11-15, applied by the
  sessions' reading), each in its own pull request stacked on the one before; merges, deployment,
  the family playtest and real devices stay the owner's. Stage 800 (client error reports) is
  implemented on `claude/stage-800-client-error-reports` (ADR 0073 §1,
  `reports/STAGE_800_COMPLETION.md`); Stage 810 (a short way to a pause) on
  `claude/stage-810-short-way-to-a-pause`, stacked on 800's (ADR 0073 §2,
  `reports/STAGE_810_COMPLETION.md`); Stage 820 ("What can I do?") on
  `claude/stage-820-what-can-i-do`, stacked on 810's (ADR 0073 §3,
  `reports/STAGE_820_COMPLETION.md`, with the first checkpoint); Stage 830 (the party's
  encyclopedia) on `claude/stage-830-party-encyclopedia`, stacked on 820's (ADR 0073 §4,
  `reports/STAGE_830_COMPLETION.md`); Stage 840 (private notes and a hero's backstory) on
  `claude/stage-840-notes-and-backstory`, stacked on 830's (ADR 0073 §5,
  `reports/STAGE_840_COMPLETION.md`); Stage 850 (a scene that brings its sound) on
  `claude/stage-850-scene-sound`, stacked on 840's (ADR 0073 §6,
  `reports/STAGE_850_COMPLETION.md`, with the second checkpoint); Stage 860 (a shorter way in
  for a guest) on `claude/stage-860-guest-way-in`, stacked on 850's (ADR 0073 §7,
  `reports/STAGE_860_COMPLETION.md`); Stage 870 (theatre of the mind on the table's screen) on
  `claude/stage-870-story-cast`, stacked on 860's (ADR 0073 §8,
  `reports/STAGE_870_COMPLETION.md`); Stage 880 (sealed envelopes) on
  `claude/stage-880-sealed-envelopes`, stacked on 870's (ADR 0073 §9,
  `reports/STAGE_880_COMPLETION.md`, with the third checkpoint); Stage 890 ("I'll come / I
  can't") on `claude/stage-890-coming-answers`, stacked on 880's (ADR 0073 §10,
  `reports/STAGE_890_COMPLETION.md`, with the program's close); each awaits the owner's
  disposition.

## Current request — the apps and the table's screen, 2026-11-15

- Owner: «давай доработаем приложения для iphone, android, ipad и вывод на телевизор». The session
  surveyed `main` (`e268e158`) on the iOS simulators, the Android emulator and in browsers at TV
  sizes, showed nineteen findings and asked; the owner chose three packages (the table's screen,
  the apps, the layout) and the TV's sound "from the DM's iPad"; an Android TV app was offered and
  not chosen. Scope `work-orders/NATIVE_TV_POLISH_2026-11-15.md`; branch `claude/native-tv-polish`
  from `e268e158`; report `reports/NATIVE_TV_POLISH_2026-11-15.md`.
- Status: implemented and verified (PR 32); on the owner's word of 2026-11-16 («сливаем») it is
  merged into `main` once its CI, run again on `main` with the memory-and-ritual package, is green.
  Not deployed, nothing published to a store.

## Request — memory and ritual, 2026-11-15

- Owner: the goal «Теплый и ламповый портал в увлекательные D&D миры», then «Да, план» for the
  package «Память и ритуал»; seven product answers (`reviews/OWNER_MEMORY_RITUAL_2026-11-15.json`).
  Program `docs/MEMORY_RITUAL_PLAN.md` (Stages 710–799: Part 1 before the family playtest, Part 2
  after it); draft work order `work-orders/STAGE_710.md`.
- Status: the plan is PR 37 (draft). Stage 710 was authorized by the owner on 2026-11-15 («Да,
  этап 710») and implemented on `claude/stage-710-previously` (ADR 0071 §1, report
  `reports/STAGE_710_COMPLETION.md`), awaiting the owner's disposition. On the owner's word of
  the same day («не спрашивай меня, а действуй по плану до конца») the stages follow the plan, each
  in its own pull request; merges and deployment stay the owner's. Stage 720 (stars and wishes) is
  implemented on `claude/stage-720-stars-and-wishes`, stacked on 710's branch
  (`reports/STAGE_720_COMPLETION.md`). Stage 730 (the next game) is implemented on
  `claude/stage-730-next-game`, stacked on 720's (`reports/STAGE_730_COMPLETION.md`); Stage 740 (the
  table's agreement and the DM's guide) on `claude/stage-740-agreement`, stacked on 730's
  (`reports/STAGE_740_COMPLETION.md`); Stage 760 (the ritual's checkpoint) on
  `claude/stage-760-ritual-checkpoint` (`reports/STAGE_760_COMPLETION.md`): Part 1 ends there;
  Stage 750 waits for PR 32. On the owner's word of 2026-11-16 («продолжаем», typed after Stage
  760's report) Part 2 goes on before the family playtest: Stage 770 (the book and the gallery)
  on `claude/stage-770-book-and-gallery`, stacked on 760's (ADR 0072 §1,
  `reports/STAGE_770_COMPLETION.md`); Stage 780 (a campaign's end, keepsakes, finished adventures in
  the account's list) on `claude/stage-780-home-between-worlds`, stacked on 770's (ADR 0072 §2,
  `reports/STAGE_780_COMPLETION.md`); Stage 790 (small comforts: text size, the DM's break
  reminder, cheers at the table) on `claude/stage-790-small-comforts`, stacked on 780's (ADR 0072
  §3, `reports/STAGE_790_COMPLETION.md`); Stage 799 (the package's close: one journey over Part
  2, the adversarial pass, the handoff) on `claude/stage-799-package-close`, stacked on 790's
  (`reports/STAGE_799_COMPLETION.md`): the package ends there, before the family playtest.
  **Merged on the owner's word of 2026-11-16 («доделывай и сливай»)**: the whole stack went
  into `main` as one merge of PR 47 (`2fc04704`), the tree CI ran green on, and PRs 37–46 are
  closed with it. Not deployed; the family playtest is the owner's. Stage 750 still waits for
  PR 32, whose two new journeys want the journey `test` of `tests/e2e/support/journey.ts`.
  Off-host backup copies are a separate task on the owner's separate word.

## Earlier request — campaign library release, 2026-11-14

- Owner: «Давай закроем все пробелы» (after the eight reworked campaigns were found to lack drawn
  battle maps, the NPC manner of speech in the game's AI, pictures that travel with a campaign, and
  a place on the server); answers: amend ADR 0020, a pull request into `main`, then deploy (asked
  again before it runs). Scope `work-orders/CAMPAIGN_LIBRARY_RELEASE_2026-11-14.md`; branch
  `claude/campaign-library` from `97e136fe`; report `reports/CAMPAIGN_LIBRARY_RELEASE_2026-11-14.md`.
- Status: done. Merged on the owner's word as PR 30 (`eed57594`, CI 8/8 green) and deployed to
  the VPS on 2026-11-15 (tag `eed5759496ea`, previous `ad652e2b5383`; protected dump
  `ltw-predeploy-20261115T050601Z.dump`; no migrations). Live check on the deployed site with a
  test workshop owner: the library's eight cards and covers, «Дождь по страховому случаю» for four
  saved READY, a text-only start, the DM's entry, all 48 bound pictures arrived, the roof fight on
  its battle map; AI and image spend 0. The test owner and the test campaign's DM sessions were
  revoked afterwards on the owner's word (their drafts stay, without access). Next, the owner's:
  the family playtest and the v1.0 tag.

## Current request — native apps, 2026-11-02

- Owner: «разработать iOS и Android приложение для игроков, чтобы оно мэтчилось с проектом + iOS и
  iPadOS приложение для DM»; four product answers, each the recommended option (a native shell
  around the shared client, no push services, the owner installs Xcode and the session the Android
  tools, the family's own devices first). Record `reviews/OWNER_NATIVE_APPS_2026-11-02.json`; program
  `docs/NATIVE_APPS_PLAN.md`; ADR 0070; scope `work-orders/STAGE_700.md` (700a–e). Branch
  `claude/mobile-apps` in the worktree `/Users/oleksandr/Documents/ltw-mobile`, one pull request; the
  rules program (Milestone B, `wip/stage-640`) continues on its own.
- Status: Stage 700 (700a–e) complete, report `reports/STAGE_700_COMPLETION.md`, install guide
  `docs/NATIVE_APPS_INSTALL.md`; awaiting the owner's merge decision. Not deployed.

## Current request — ten fantasy campaigns for 3–8 players, 2026-11-08

- Scope `work-orders/FANTASY_TEN_2026-11-08.md`; ten original Russian fantasy campaigns,
  each with a dedicated owner-requested GPT-6 Astra / max author. Every campaign supports
  all party sizes 3–8 plus DM and mixed teenage/adult play at 12+ or 14+.
- Isolated sources/books `campaigns/fantasy-2026/`, tools `scripts/fantasy-campaigns/`;
  cross-session comparison `campaigns/fantasy-2026/DISTINCTNESS.md`. Preserve concurrent work.
- Delivered locally: 80 sessions, 60 READY party variants, 41 passing scoped tests and
  192 HTML pages checked at four widths. Report `reports/FANTASY_TEN_2026-11-08.md`;
  handoff `handoffs/FANTASY_TEN_2026-11-08.md`. Human play acceptance remains pending.
  No deployment, publication, provider generation job or real activation was performed.

## Current request — ten dark fantasy campaigns, 2026-11-08

- Scope `work-orders/DARK_FANTASY_TEN_2026-11-08.md`; ten original Russian dark fantasy
  campaigns, 3–7 players plus DM, four mixed teenage/adult 14+ stories and six 18+ stories.
  Each has a separate owner-requested GPT-6 Astra / max author.
- Separate sources/books `campaigns/dark-fantasy-2026/` and tools `scripts/dark-fantasy/`.
  Owner's primary criterion: distinct plots across sessions. Compare current source and
  thread updates; record narrative engines in `campaigns/dark-fantasy-2026/DESIGN_MATRIX.md`.
- Complete local delivery: 50 READY variants, 80 sessions / 240 scenes, 70 heroes; 52 tests
  and 800 layout states passed. Report `reports/DARK_FANTASY_TEN_2026-11-08.md`; handoff
  `handoffs/DARK_FANTASY_TEN_2026-11-08.md`. Human playtesting/owner acceptance not claimed.
  No deployment, publication, provider generation job, real activation, DB mutation or new stage.

## Current request — ten detective noir campaigns, 2026-11-08

- Scope `work-orders/NOIR_TEN_2026-11-08.md`; ten original Russian adult campaigns for 3–8
  players plus DM, each written by its own owner-requested GPT-6 Astra / max agent.
- Isolated collection `campaigns/noir-2026/` and tools `scripts/noir-campaigns/`; comparison
  register `campaigns/noir-2026/DISTINCTNESS.md`. Other sessions' edits are preserved.
- Local delivery complete: 10 campaigns, 80 sessions, 60 READY variants, 41 passing tests;
  186 HTML pages passed all four layout widths. Report `reports/NOIR_TEN_2026-11-08.md`
  and handoff `handoffs/NOIR_TEN_2026-11-08.md` record exact scope and evidence.
- No human playtest, deployment, publication, provider job or real activation.

## Current request — ten distinct campaigns, 2026-11-08

- Owner requests ten additional campaigns in different genres for larger tables, including
  several 21+, with a dedicated GPT-6 Astra max-effort agent for each. This specific request
  overrides older single-model defaults within `work-orders/TEN_CAMPAIGNS_2026-11-08.md`.
- Primary clarification: plots must not resemble campaigns being made in the other session.
  Compare family, mixed-ages, fantasy, dark-fantasy and noir plots; `campaigns/collection-2026/DISTINCTNESS.md`.
- Local delivery complete: ten campaigns, 80 sessions, 34 READY variants, 41 passing checks;
  183 pages passed layout review. `reports/TEN_CAMPAIGNS_2026-11-08.md` and
  `handoffs/TEN_CAMPAIGNS_2026-11-08.md` record evidence and human-playtest limits.
  Content is in `campaigns/collection-2026/`, tools in `scripts/campaign-collection/`.
  Preserve the parallel session's source and application changes.
  No deployment, publication, real activation, provider call or new numbered stage is authorized.

## Current request — ten additional campaigns for 3–7 players, 2026-11-08

- Scope: `work-orders/MIXED_TEN_CAMPAIGNS_2026-11-08.md`; separate from concurrent
  `collection-2026`, Lighthouse, Acorn Express and Moon Pearl work. Each campaign is assigned
  to its own requested GPT-6 Astra / max agent by the owner's explicit instruction.
- Owner priority: plots must differ from the other sessions. Comparison register:
  `campaigns/mixed-ages-2026/ORIGINALITY.md`. Eight mixed teen/adult campaigns and two older-teen
  genre campaigns, eight sessions each, five 3–7-player variants. Delivery complete: all 50
  variants READY, 80 native checks PASS, local books verified at four widths. Catalogue:
  `campaigns/mixed-ages-2026/index.html`; report `reports/MIXED_TEN_CAMPAIGNS_2026-11-08.md`,
  handoff `handoffs/MIXED_TEN_CAMPAIGNS_2026-11-08.md`. No human playtest or owner acceptance
  is inferred; no new numbered stage, deployment, publication or real activation is authorized.

## Current request — third complete campaign, 2026-11-08

- Owner request: «Давай еще кампанию». Scope: `work-orders/MOON_PEARL_2026-11-08.md`.
- «Тайна Лунной Жемчужины»: `campaigns/moon-pearl/index.html`; standalone underwater
  mystery for one adult DM and three players, twelve evenings, 34 selected illustrations,
  five READY native party variants and a complete 42-page local book. Scoped verification is
  complete; full browser regression passes 247 tests. Shared global unit/lint/format failures
  in concurrent collections are recorded honestly in `reports/MOON_PEARL_2026-11-08.md`.
  Handoff: `handoffs/MOON_PEARL_2026-11-08.md`; real family play acceptance remains pending.
- Latest focused A11/A12 revision replaces the weather-scene automata with tide-light observation;
  two optional encounters remain. All five variants and the book were rebuilt and checked.
  Current addendum: `reports/MOON_PEARL_A11_REVISION_2026-11-08.md`; its evidence preserves the
  rejected intermediate cargo scene and the initial delivery. No saved game was changed.
- The owner's originality follow-up authorized the specific Acorn F2 content revision:
  `work-orders/ACORN_ORIGINALITY_REVISION_2026-11-08.md`, report of the same name. Its early
  voluntary letter, open experiment, practical station handover and reversible final outing
  replace the repeated confession/council structure. Art and old evidence are preserved.
- Preserve Lighthouse, prior evidence and concurrent collection work. No new numbered stage,
  production dependency, provider call, deployment or real activation is authorized.

## Current request — second complete campaign, 2026-11-08

- Owner goal: «Сделай еще одну захватывающую кампанию полтностью». Scope:
  `work-orders/ACORN_EXPRESS_2026-11-08.md`; the established one-adult-DM / three-player
  preferences carry forward. No new numbered product stage.
- «Экспресс “Тысяча Желудей”»: `campaigns/acorn-express/index.html`, twelve complete evenings,
  a separate native package with all party variants and 31 original illustrations. The earlier
  Lighthouse pack and its evidence remain intact. Report: `reports/ACORN_EXPRESS_2026-11-08.md`;
  handoff: `handoffs/ACORN_EXPRESS_2026-11-08.md`. Human play acceptance and real activation
  remain separate from technical verification.

## Current request — family campaign, 2026-11-08

- Owner goal: a complete illustrated adventure for one adult DM and three players, including
  ages 8 and 14, with wonder, mysteries, humour and an affecting ending; fix encountered issues.
  Scope: `work-orders/FAMILY_CAMPAIGN_2026-11-08.md`. This content delivery does not start a new
  numbered product stage.
- «Маяк Между Ветрами»: `campaigns/lighthouse/index.html`, twelve evenings, native campaign
  package and thirty selected original illustrations. Start/import instructions are in its README.
  Report: `reports/FAMILY_CAMPAIGN_2026-11-08.md`; handoff:
  `handoffs/FAMILY_CAMPAIGN_2026-11-08.md`. Technical verification is recorded there; family play
  acceptance, real campaign activation and deployment are not inferred from automated checks.

## Current request — product completion, 2026-11-01

- Owner: «доделай проект до конца … полностью играбельный от А до Я … отвлекай меня по минимуму».
  Record `reviews/OWNER_PRODUCT_COMPLETION_2026-11-01.json`; program and delegated decisions
  `docs/PRODUCT_COMPLETION_PLAN.md`; current scope `work-orders/STAGE_500.md` onward (500–540).
  One branch and pull request for the program; the owner is asked once at the end to merge and deploy.
- Status: Stages 500–540 complete (reports `reports/STAGE_5[0-4]0_COMPLETION.md`), merged with
  PR 23 and deployed to the VPS on 2026-11-02.
- Current program (owner approval 2026-11-02, `reviews/OWNER_FULL_GAME_2026-11-02.json`):
  `docs/FULL_GAME_PLAN.md` — table and online play, Stages 600–699 in four milestones; work orders
  `work-orders/STAGE_6xx.md`; one pull request per milestone. Milestone A on `claude/full-game-a`:
  Stage 600 (accounts and the hub, ADR 0041), Stage 605 (a party for the table), Stage 610 (the
  table display, ADR 0042), Stage 620 (the DM's screen, ADR 0043) and Stage 630 (the player's
  companion and online play, ADR 0044) complete (`reports/STAGE_6{00,05,10,20,30}_COMPLETION.md`):
  Milestone A is done, merged with PR 24 (`a04f284`, not deployed); the native apps (Stage 700,
  ADR 0070) merged with PR 25 (`0e7f47e`). Milestone B on `claude/full-game-b` is complete
  (`reports/MILESTONE_B_COMPLETION.md`): Stages 640, 650 and 660, main merged in, one pull request.
  Stage 640 (conditions and actions, ADR 0045,
  `work-orders/STAGE_640.md`) — 640a, the 15 conditions and Exhaustion, and 640b,
  the actions beside Attack and Magic, done; 640c, reactions beyond Counterspell (opportunity
  attacks, the readied attack, Shield, Uncanny Dodge, Hellish Rebuke, Heroic Inspiration on attacks
  and on table checks; ADR 0046), done; 640d, the weapons (ADR 0047: properties, masteries, the
  other hand, ammunition; Unarmed Strike's grapple and shove, the object at hand), done; 640e,
  hit points (ADR 0048: temporary hit points, a lowered maximum, resistance, vulnerability and
  immunity, knocking out and first aid, objects to break), done; 640f, space and movement (ADR
  0049), in progress: its first part — size and space, walls, squeezing — and its second —
  speeds, water, raised ground and pits, flying, climbing, swimming, crawling, jumping, burrowing
  and falling — and its third — Feather Fall, the reaction to a fall, and underwater combat —
  done, and its fourth, mounted combat, done: Stage 640f is complete. 640g, the world around
  (ADR 0050), done: light and sight, rests by the full rules, hazards, poison and armor. Stage
  640 is complete. Stage 650, the SRD data (ADR 0051, `work-orders/STAGE_650.md`), complete:
  650a, the import and the text catalogs (339 spells, 330 stat blocks) and the About page, done;
  650b, spells as data (ADR 0052: the mechanics layer, any SRD spell cast through the World
  Engine, the tray's spells with their slot), done; 650c, monsters as data (ADR 0053: the stat
  blocks as the engine's, the DM's bestiary, breaths with Recharge, Pack Tactics, Magic
  Resistance, legendary attacks, the fight's difficulty), done; 650d, items as data (ADR 0054),
  done: part 1, the SRD's equipment in the catalog and the DM's catalog in the open pack; part 2,
  magic items in the catalog (made on a base, +N bonuses, healing potions); part 3, attunement and
  the protection items; part 4, charges at the dawn, identifying and curses. 650e (ADR 0055),
  done: part 1, the rules reference (the glossary and the toolbox as data, the Rules sheet, terms
  in place); part 2, the Toolbox at the table (traps, mental stress, contagions); parts 3 and 4,
  the Russian rules text (the reference, spells, stat blocks, magic items and equipment, held
  complete by a test) and the catalogs' art by kind (schools, creature types, item looks). Stage
  660, characters from the SRD (ADR 0056, `work-orders/STAGE_660.md`), complete: the data, the
  builder, advancement, features in play, and the table's life (campaign options, death and
  raising, languages and the printable sheet, a character from another campaign, a portrait wish,
  the four summons, Wild Shape). Milestones B and C merged into main on the owner's word
  (2026-11-04: PR 26 as `2a96db0c`, PR 27 as `dffa0149`; not deployed). Milestone D on
  `claude/full-game-d` is complete (`reports/MILESTONE_D_COMPLETION.md`): Stage 690 (atmosphere,
  ADR 0059), Stage 695 (voice, ADR 0060; the relay's ports are the owner's), Stage 697 (local mode
  and a campaign's move between servers, ADR 0061) and Stage 699 (release 1.0, ADR 0062); merged on
  the owner's word as PR 28 (`ad652e2b`). Milestones A–D deployed to the VPS on 2026-11-04 (tag
  `ad652e2b5383`, previous `a959e70eced7`; protected dump `ltw-predeploy-20261104T184829Z.dump`;
  the restore drill passed on the new schema). The review campaign was kept, not reset (the owner's
  choice: it was an unplayed seed); a new DM invitation for it, valid 7 days, went to the owner
  privately, and new campaigns of either adventure start from the hub. Next, the owner's: the
  family playtest and the v1.0 tag; optionally the voice relay's ports, AI keys and ceilings.

## Current request — AI campaigns, 2026-10-30

- Latest owner disposition: «Принимаю 380. Остальные технические контрольные точки
  проходи самостоятельно, готовый функционал покажи в конце».
  `reviews/OWNER_CAMPAIGN_CONTINUATION_2026-10-30.json` accepts Stage 380 and
  supersedes intermediate technical HARD STOP requirements for Stages 390–450.
  The session keeps scoped stages, checks, adversarial passes and reports and
  continues autonomously. Final functionality is shown to the owner; no runtime
  DM confirmation, architecture invariant, deployment or human-acceptance boundary
  is waived. Current implementation scope: `work-orders/GATE_07_REMEDIATION.md`.

- In the current project chat the owner requested AI-generated campaigns with
  scenario and visual preview, approved implementation of the proposed Stages
  370–450 («выполняй реализацию всех этапов»), and removed monetary AI limits
  («Бюджет пока неограничен»). This monetary policy supersedes the older finite
  text/image spending requirements below for this owner's authorized work.
- The implementation must represent unlimited spending explicitly and retain
  actual/unknown cost accounting, provider allowlists, authentication, cancellation,
  timeouts and bounded retries. Stage 380 implements this policy; existing
  installations retain their stored finite mode until migration and explicit
  unlimited-policy activation. No credential or provider/model change
  is authorized by the monetary-policy correction alone.
- The owner accepted the detailed Stage 370 contract and ADR 0038 with
  «Выполняй реализацию всех этапов. Подтверждаю». Disposition and exact hashes:
  `reviews/STAGE_370_OWNER_DISPOSITION_2026-10-30.json`. The original design,
  proposed ADR and initial handoff remain frozen as reviewed artifacts; this
  disposition supersedes their pending-status text. Stage 370 is accepted.
- Stage 380: implemented and accepted by the owner on 2026-10-30. Its final
  offline validation passed: 3,016 unit, 254 integration, 144 browser tests.
  Report: `reports/STAGE_380_COMPLETION.md`; acceptance and delegated continuation:
  `reviews/OWNER_CAMPAIGN_CONTINUATION_2026-10-30.json`.
- Stage 390: **TECHNICALLY_VERIFIED**, scoped by
  `work-orders/STAGE_390.md` and `docs/STAGE_390_DESIGN.md`. Strict packages,
  immutable owner-private revisions and isolated World Engine materialization are
  implemented and verified: 3,049 unit, 261 integration and 144 browser tests pass. No real credentials,
  default local DB, production campaign or deployment has been changed.
- Stage400: **TECHNICALLY_VERIFIED**, `work-orders/STAGE_400.md`.
  Durable AI preparation jobs and admitted-provider integration; full offline
  validation passed:3,100unit,284integration,144browser tests. Report and technical
  handoff: `reports/STAGE_400_COMPLETION.md`, `handoffs/STAGE_400_REQUEST.md`.
  Live-provider quality remains unperformed and carried to450, never inferred from
  scripted tests.
- Stage410: **TECHNICALLY_VERIFIED**, `work-orders/STAGE_410.md`.
  Private linked scenario inspection, immutable basic corrections and generation
  browser; full offline validation passed:3,132unit,286integration,156browser tests.
  Report:`reports/STAGE_410_COMPLETION.md`. Continue to420 under delegated authority.
- Stage420: **TECHNICALLY_VERIFIED**, `work-orders/STAGE_420.md`. Scoped owner/
  character visual preview, durable private pictures and explicit chosen manifests.
  Full offline validation passed:3,185unit,306integration,164browser tests;36layout/
  axe state-width combinations passed. Report:`reports/STAGE_420_COMPLETION.md`.
- Stage430: **TECHNICALLY_VERIFIED**, `work-orders/STAGE_430.md`. Complete typed
  manual editing, protected content/images, directed EDIT proposals, full review,
  explicit adoption and restore-as-new. Full isolated validation:3,267unit,331PG,
  172browser tests;44layout/axe state-width combinations,88screenshots,0violations.
  Report:`reports/STAGE_430_COMPLETION.md`; checkpoint`689967c`.
- Stage440:**TECHNICALLY_VERIFIED**, `work-orders/STAGE_440.md`,
  `docs/STAGE_440_DESIGN.md`. Confirmed atomic bootstrap, exact pictures,
  immutable per-campaign content, closed provisioning, owned-campaign entry and
  cookie-race protection. Full isolated validation:3,350unit,339PG,180browser;
  four-width audit:36combinations,0errors/warnings/axe violations.
  Report:`reports/STAGE_440_COMPLETION.md`. Continue450 under delegated authority.
- Stage450:**TECHNICALLY_VERIFIED / OWNER_DEMONSTRATION_READY**,
  `work-orders/STAGE_450.md`. Complete admitted-runtime PG generation/edit/
  preview/activation/access/play journey, investigation/social/combat/replay
  specimens and deferred private editor loading. Full isolated validation:
  3,352unit,340PG,184browser. Four-width audit:44combinations,0errors/warnings/axe.
  Report:`reports/STAGE_450_COMPLETION.md`. Base440 checkpoint:`552d418`.
  Technical implementation370–450 is delivered. At that offline checkpoint,
  human acceptance and live-provider quality/cost/latency were PENDING/NOT_RUN.
  Its isolated local demonstration uses labelled scripted responses and curated
  raster fixtures. Those checks changed no default DB, real provider or deployment.
- Live continuation authorized2026-10-30:after identifying Anthropic
  `claude-sonnet-5-5`, the owner replied «Разрешаю» to one live campaign run.
  Authority:`reviews/OWNER_LIVE_CAMPAIGN_AUTHORIZATION_2026-10-30.json`;
  active scope:`work-orders/STAGE_450_LIVE.md`. The actual admitted GENERATE and
  same-draft EDIT used Sonnet5.5; all8requests settled for$0.661081 with0openhold.
  The initial cast omitted its entities; AI repair supplied them. Five illegal
  location skill checks were then explicitly changed to inspect in OWNER revision2,
  which is READY. This is not a claim of first-try automatic quality. Stage-owned
  semantic validation now feeds these defects into bounded native repair.
  Actual PG preview audit:36state/width combinations,72PNGs,0layout/axe/console
  findings. Full post-fix isolated validation passed:3,395unit/373files,
  341PG/60files,184browser;context1,475files,0over. Its temporary validation
  database was dropped; the real paid ledger remains retained. Report:
  `reports/STAGE_450_LIVE_RESULT_2026-10-30.md`. Human acceptance remains pending;
  no activation, live images, provider substitution or default DB change occurred.
- 2026-10-31: Stages 370–450 merged into `main` (`64efe21`, PR 13). Gate 07, an
  independent read-only security and invariant review of the workshop
  (`reviews/GATE_07_SECURITY_REVIEW_2026-10-31.md`, PR 16), found no Critical or High
  and four Medium findings. The owner disposed «Да, исправить», with moderate job
  bounds and a separate picture grant
  (`reviews/OWNER_GATE_07_DISPOSITION_2026-10-31.json`). Scope:
  `work-orders/GATE_07_REMEDIATION.md`; report: `reports/GATE_07_REMEDIATION.md`;
  ADR 0038 amendment 2026-10-31. Lows G07-05…G07-10 await a later disposition, and a
  Gate 07 retest is the owner's call.
- 2026-10-31: Stage 460 (item catalog, possession and in-play item actions; ADR 0039, owner decisions: original
  Ravenford catalog, in-play actions included) is implemented on `claude/stage-460-items`, locally verified; report
  `reports/STAGE_460_COMPLETION.md`. Stages 470 (items in AI campaign packages) and 480 (item art) are not started.
- 2026-10-31: Stage 470 (starting possessions in campaign packages, Ravenford starting gear) is implemented on
  `claude/stage-470-campaign-items`; Stage 480 (item pictures) has client support and recipes but **no pictures**: the image
  channel is out of quota until 2026-11-04. Report `reports/STAGE_470_480_COMPLETION.md`.
- 2026-10-31: Stage 490 (items in combat with turn economy, part of a stack, NPC gear) and the Gate 07 Lows G07-06…G07-10 are
  implemented on `claude/stage-490-items-in-combat`; report `reports/STAGE_490_COMPLETION.md`. G07-05 and the Gate 07 retest stay
  the owner's call.
- Stages440–450 continue after their scoped technical verification under the
  owner's delegated continuation. Runtime confirmation and final human acceptance
  remain the owner's actions.
- Stage 370's full offline validation passed (2,985 unit, 237 integration, 132
  browser tests). Those results validate its documentation checkpoint, not the
  new Stage 380 implementation; the fresh Stage 380 results are recorded above.
- One session, one selected model remains the policy. No assigned orchestrator,
  separate reviewer/model gate, deployment, publishing or v0.1 tag is introduced.
  Existing human acceptance deferrals and Stage 360 obligations remain recorded.

## Current owner policy — 2026-10-15 (supersedes all older assignments)

- One session, one model: the model selected in the session plans, implements, verifies and reports.
  No orchestrator, no separate writer/reviewer role assignments, no model or effort pinning, no
  `reviewer-cli`, no Codex/Astra/Fable/Sol/Opus-max gates. Contract: `AGENT_WORKFLOW.md` v2.0.
- The owner decides product questions, authorizes each stage and gives dispositions; the session
  stops at every checkpoint. Independent review is optional and never blocks.
- Existing scope, spending restrictions (ADR 0032: owner authorization, stored operator approval,
  verified catalog entry, never read `.env.local`), checkpoint dependencies and human acceptance
  deferrals remain.
- Everything below this section up to "Current continuation" and the older sections is **historical
  record** of the 2026-10-11/12 role-based process; preserve it, do not follow its role rules.

## Current status — 2026-10-27

- Authorized by the owner (`reviews/OWNER_DECISIONS_9_2026-10-15.json`): Stages 310, 320, 330, 340,
  350, the Gate 06 red-team pass (355) and the non-human parts of 360; the session adopts each
  stage's design without stopping; each stage on its own branch and PR, merged on green CI. Owner
  play acceptance (290 onward) and all manual checks are deferred to the owner; no v0.1 tag before
  the owner's human playtests.
- Stage 300: merged (PR 3). Stage 310: merged (PR 4, `091aa13`); one independent review of B/C
  with all findings fixed; report `reports/STAGE_310_COMPLETION.md`.
- Stage 320: merged (PR 5, `4a4218f`); independent reviews of parts A and B/C with all findings
  fixed; report `reports/STAGE_320_COMPLETION.md`.
- Stage 340: merged (PR 6, `28a49b6`); independent security reviews of both parts with all
  findings fixed; report `reports/STAGE_340_COMPLETION.md`.
- Stage 330: merged (PR 7, `0b4bdcf`, 2026-10-24); server, curated GPT set of 45 pictures, DM
  controls, figures, battle map, Chronicle art; one authorized live OpenRouter smoke ($0.240833 of
  $5); independent review of the client with all findings fixed; reports
  `reports/STAGE_330_COMPLETION.md`, `reports/STAGE_330_IDENTITY.md`.
- Stage 350: merged (PR 8, `0cc8d8d`, 2026-10-27) after CI fixes for the hosted runner.
  The owner confirmed on 2026-10-24 that stage PRs are merged on green CI.
- Gate 06 (Stage 355): PASS after remediation and retest (`reviews/ASTRA_GATE_06_REPORT.md`,
  PR 9 `gate-06-fixes`): five independent teams on their own deployments of `0cc8d8d`, one High
  (semantic IDs of unidentified entities), one Medium (state pictures of unobserved entities),
  Lows; all fixed and retested; G06-client-02 (visible equipment before identification) awaits
  the owner. Next: the non-human parts of Stage 360 (AI stand-in pass, playtest kit, prepared
  release), no v0.1 tag.
- Spending: paid runtime calls only within the stored operator ceilings (ADR 0032); in-play images
  through OpenRouter within $5 (Stage 330); never read `.env.local`.

## Current checkpoint (historical, 2026-10-11/12)

- Source baseline: `bc6c116`, branch `stage-300-live-ai`, PR 3 (stacked on Stage 290, PR 2).
- Committed 2026-10-11: `f7518a6` holds accepted A, B1 repair 4 and all review evidence (no source
  change after the reviewed B1 manifest).
- Stage 300: implemented, independent acceptance pending. The spending ledger and trace
  deliverables require review; the original $30 approval claim is withdrawn.
- Owner decisions 2026-10-11 (`reviews/STAGE_300_OWNER_DECISIONS_2_2026-10-11.json`): explicit
  $30 cumulative Stage 300 text-provider grant (Anthropic and DeepSeek combined); NPC dialogue uses
  Sonnet 5.5, blind comparison waived; play testing of Stages 290/300 deferred. Chronicle after
  session close and preparation without an active session stay local-only (earlier decision).
- Stage 310: continuation authorized 2026-10-11; DM skip/act policy decided the same day. Design
  preparation may proceed, but dependent implementation waits for the Stage 300 checkpoint and
  fresh Astra/Fable xhigh architecture approval. No Stage 320 work is authorized.
- Owner decisions 3 (same day): runtime text model is Sonnet 5.5 only for all four capabilities (no
  Opus or DeepSeek at runtime; the $30 grant covers Sonnet only). Route configuration changes with B2.
  Paid AI stays limited to active play sessions and registered evaluation runs; no test campaign.
- No paid runtime calls yet: the $30 grant is recorded, but no operator billing-account/approval
  records exist, daily/campaign/session sub-ceilings within it are unset, and B1/B2 are not accepted.
- Stage 300 remediation drafts 1–3 received CHANGES REQUIRED. Draft 4 pins bounded whole-request
  and accounting deadlines, uniform runtime-session eligibility, restrictive automatic stops without
  lock upgrades, denied-repair/suspect-output outcomes and post-terminal evidence arithmetic.
  Draft 4 SHA256: `beb33666dc682f04719e6ae9a50c1139bf4ff2f09d2d9637ccfef0efbf55ada5`.
  It is not approved: Fable APPROVE, Opus CHANGES REQUIRED (review 4). Reviews 2–4 used the prior Opus/Fable policy; actual native Anthropic responses verified
  their identities. The current owner policy requires renewed Astra/Fable xhigh approval; prior
  approvals do not satisfy that gate. Astra response identity must be verified anew.
  Historical Astra reports remain unchanged. The local-only preparation/closed-session Chronicle
  limitation still requires owner product disposition before checkpoint C completion.

## Checkpoint boundaries

1. Stage 300 baseline audit returned technical FAIL; see
   `reviews/STAGE_300_AUDIT_DISPOSITION_2026-10-11.md`. Acceptance remains pending under the new
   fresh Sol/Opus xhigh acceptance assignment; the findings still require closure.
2. Obtain dual architecture approval for any material Stage 300 remediation, then delegate one
   cohesive implementation task and obtain fresh independent Sol/Opus xhigh acceptance of the exact artifact.
3. Obtain dual approval of the Stage 310 design, then implement reviewed checkpoints covering
   scoped change signals/recovery, DM proxy actions, and persistent authoring history.
4. Owner plays affected flows. Preserve pending acceptance accurately; stop at Stage 310 boundary.

## Current continuation — remediation draft 7

**Checkpoint C: ACCEPTED 2026-10-12** (`reviews/STAGE_300_CHECKPOINT_C_ACCEPTANCE_2026-10-12.json`).
Fresh Opus 5.5 xhigh and Opus 5.5 max both PASS on the repair-1 artifact (handoff
`handoffs/STAGE_300_CHECKPOINT_C_REQUEST.md`, dirty listing `7f4c4eb4…`). The Stage 300 remediation
(A, B1, B2, C) is complete. Sonnet 5.5 has a verified catalog entry
(`reviews/STAGE_300_CATALOG_VERIFICATION_CLAUDE_SONNET_5_5_2026-10-12.md`); runtime relevance uses
no paid model (decisions 6). Owner-approved Low deferrals are listed in the acceptance record.
Operator records created 2026-10-12 in the local development database
(`reviews/STAGE_300_OPERATOR_RECORDS_2026-10-12.json`): account `anthropic-owner` ($15/day) and
approval `stage-300-sonnet` ($30 stage, $15 campaign/day, $10 per session and per evaluation run,
campaign `ravenford`). They stay inert until `.env.local` selects remote routes and the approval.
Any live run needs separate owner authorization; owner play acceptance of Stages 290/300 stays
deferred. No paid runtime calls so far.

**Checkpoint B2: ACCEPTED 2026-10-12** (`reviews/STAGE_300_CHECKPOINT_B2_ACCEPTANCE_2026-10-12.json`).
Fresh Opus 5.5 xhigh and Opus 5.5 max both PASS on the repair-1 artifact (handoff
`handoffs/STAGE_300_CHECKPOINT_B2_REQUEST.md`, dirty listing `589b980e…`); reports, receipts and
evidence under `reviews/`. Owner-approved deferrals: unconfirmed-COMMIT hold (F4), Sonnet 5.5
allowlists (catalog verification), flaky transaction-bounds test L-N1 (first item of C). The
verified pricing catalog is empty, so every remote route is refused and nothing is sent. Next:
checkpoint C on owner go-ahead. Live use additionally needs owner-authorized catalog verification
for Sonnet 5.5 and operator approval records within the $30 grant. No paid runtime calls.

**Checkpoint B1: ACCEPTED 2026-10-11** (`reviews/STAGE_300_CHECKPOINT_B1_ACCEPTANCE_2026-10-11.json`).
Opus 5.5 xhigh PASS (repair 4) and a fresh Opus 5.5 max PASS
(`reviews/STAGE_300_CHECKPOINT_B1_OPUS_MAX_REVIEW_2026-10-11.md`, receipt and evidence) on the same
artifact (manifest `188e7f16…`, commit `f7518a6`). The Opus max review found 0 Critical/High and 7 Low
findings, carried into B2 in the acceptance record. B2 may start after owner go-ahead, implementing
the approved draft 7 B2 scope plus the approved stop-scope delta. No paid runtime calls before B2 is
accepted. The Sol attestation notes below are historical.

Draft 7 pins outcome freeze, unique atomic caller-outcome/trace finalization and bounded recovery.
Recovery leaves a permanent diagnostic-only record when delivery is unknowable. It also addresses
global bucket/stop identity, operator locks, authorization references, local identity/decline behavior,
mandatory positive ceilings and the offline evaluation CLI at A. Checkpoint A source implementation is complete; initial acceptance found required repairs.
Current design SHA256: `23e53e4d24e01e6b3752c61de1f698a594c2ee763a746f184f062cebfef4aab2`.
Architecture draft 7: APPROVED by independent Astra xhigh and Fable xhigh on the hash above.
Evidence: `reviews/STAGE_300_ASTRA_DESIGN_REVIEW_7_2026-10-11.md`,
`reviews/STAGE_300_FABLE_DESIGN_REVIEW_7_2026-10-11.md` and review 7 receipts.
Checkpoint A: ACCEPTED (Sol xhigh PASS and Opus xhigh PASS) on manifest SHA256
`0c5e7373fee933f92b259798531cd51401022bc7c6446da16535435dffe5e63e`.
Evidence: `reviews/STAGE_300_CHECKPOINT_A_{SOL,OPUS}_REVIEW_REPAIR_2_2026-10-11.md`,
`reviews/STAGE_300_CHECKPOINT_A_ACCEPTANCE_RECEIPTS_2026-10-11.json` and accepted manifest.
Full offline validate: 1674 unit, 138 integration, 45 E2E. No paid runtime calls.
Current owner transport decision: use Codex Desktop native subagents for OpenAI roles; Codex CLI
is excluded for subsequent work. Claude Code CLI remains authorized for Anthropic roles.
The owner’s refusal of a B1 native-configuration evidence exception remains effective; Desktop
review configuration alone does not satisfy the actual-model gate. No silent identity waiver.

Checkpoint B1 repair 1: independent reviews completed; see repair-1 reports and receipts.
Sol Desktop technical FAIL; actual response-model attestation remains unavailable and its named gate pending.
Checkpoint B1 repair 2: independent technical PASS from Desktop Sol and Opus on the same artifact.
Sol actual-model attestation is unavailable, so B1 acceptance remains pending.
Checkpoint B1 repair 3: Opus technical PASS; Desktop Sol technical FAIL for rejected-error
inspection (one invocation without an attempt/end; unrecognized error codes).
Checkpoint B1 repair 4: technical PASS from independent Desktop Sol/xhigh and Opus/xhigh.
Reviewed artifact: manifest `188e7f16d6f6ae7082bf82b05a5769b343a2e81dd55e65265e6b6f42a3b82729`.
Full offline validation: 2042 unit, 138 integration, 45 E2E; 652 active files, zero over limit.
Reports: `reviews/STAGE_300_CHECKPOINT_B1_{SOL,OPUS}_REVIEW_REPAIR_4_2026-10-11.md`.
B1 is NOT ACCEPTED: actual response-model/effort attestation for native Desktop Sol is unavailable;
the owner declined a configuration-only exception. Opus actual response model and native subscription
routing are confirmed by its receipt. No Codex CLI, API billing or usage credits were enabled.
B2 remains blocked by this named-model evidence gate; no dependent implementation has started.
The approved architecture and all 30 accepted A accounting/migration files remain unchanged.
Opus advisory A1 remains a B2 design/integration constraint, not authorization for paid calls.
The owner clarified: exclude Codex CLI, retain Claude Code CLI for Anthropic roles.
Desktop attestation investigation: existing session IDs/auth mode are confirmed, but existing logs
contain no raw server model metadata. A reversible SSE-trace GUI restart is prepared, not applied.
Evidence: `reviews/STAGE_300_SOL_DESKTOP_ATTESTATION_INVESTIGATION_2026-10-11.json`.
Owner deferred the diagnostic restart; scripts are preserved under
`reviews/evidence/sol-desktop-attestation-2026-10-11/`. Decision and resumption steps:
`reviews/STAGE_300_SOL_DESKTOP_ATTESTATION_OWNER_DECISION_2026-10-11.json`.
B1 acceptance remains pending; the diagnostic candidate is not proof.
Initial B1 artifact (historical, superseded by repair 4 above): independent Opus xhigh PASS; independent Sol xhigh FAIL
(two High, two Medium). Both reviewed the same pinned source artifact, manifest SHA256
`077be8cde263d8510d4fda8af6040717faf4c705da962f47bad3f3dbf769f357`; source unchanged.
Owner declined the native-configuration exception, then explicitly authorized a Codex CLI attempt.
Sol CLI fresh session `01a12a46-565a-7f71-8bfa-63c197dcf361` confirmed actual `gpt-6.1-sol/xhigh`
in all 23 completed server response envelopes, via native ChatGPT backend and forced ChatGPT auth.
No API key/billing or model fallback; no exception needed. Required Sol assessment is now completed,
but technical acceptance failed. Construction guard remains; B2 implementation may not start.
Evidence: `reviews/STAGE_300_CHECKPOINT_B1_{SOL,OPUS}_REVIEW.md`, reviewed manifest,
review receipts, Sol CLI receipt and response-metadata JSONL. Sol independently reproduced:

- High: getter/mutable-array bypass of runtime provider identity;
- High: inherited usage keys bypass fail-closed billing or erase known facts;
- Medium: cancellation during callbacks/preparation still invokes provider/fetch;
- Medium: invalid initial local-only intent is attempted twice.
  Sol typecheck/context-budget and native source/HTTP probes passed outside these counterexamples;
  Vitest collected zero tests because the read-only sandbox blocked temporary config/SSR writes.
  The separate Opus 466-test focused PASS and the supplied full validation remain historical evidence,
  not approval of these failures. Opus's route-separator Low finding remains tracked as well.
  Next development requires Opus xhigh repair in the existing B1 implementation session, regressions
  first, fresh exact artifact/checks and independent Sol/Opus xhigh re-review before B2. This review
  request changed no implementation and started no repair or B2 work.
  Implementation Opus 5.5 medium session `15ae1625-61f1-4101-94e2-bfab23ace5cb` released ownership.
  Frozen-tree offline validate: 1857 unit, 138 integration, 45 E2E; validated manifest SHA256
  `f99adf943457f8f1e885b846766e573a8a3ed4e8d54aaab432212ed1b6250933`.
  B2 stop-scope delta draft 2: APPROVED independently by Astra/Fable xhigh, exact SHA256
  `6bba003055bfd53ac4e069d01d5bf6e3a5a6e272fddb41a2f8305b55e153b485`;
  see `docs/STAGE_300_B2_STOP_SCOPE_DESIGN.md` and `reviews/STAGE_300_B2_STOP_SCOPE_*`.
  B2 implementation waits for B1 dual acceptance; no live enablement.
  Owner product decisions confirmed 2026-10-11: ceilings through operator CLI records;
  DM preparation without an active play session and Chronicle after session closure stay local only.
  Evidence: `reviews/STAGE_300_PRODUCT_DECISIONS_2026-10-11.json`. No paid runtime authorization.
  Draft 6 received Astra APPROVE and Fable CHANGES REQUIRED. Draft 7 separates request-start from
  admission, unifies request/trace UUID, pins storage-step deadlines and clarifies prepare/dispatch,
  test-only brands, operator-attested billing identities, dialogue timing and immutable late attempts.
  The missing-tool paid-repair delta is explicit. Draft 6 approvals cannot approve this new hash.
  Draft 5 received CHANGES REQUIRED from both reviewers. Draft 6 adds explicit no-start nullable-ID
  responses, narrow NPC session wiring, one account-owned global ceiling, database-coordinated
  finalization/recovery deadlines, conservative open-hold evidence, cross-midnight stop locking and
  missing source boundaries. Review 5 reports/receipts remain unchanged. The current Astra native
  configuration exception permits the next named review; it does not approve draft 5 or 6.
  Previous draft 4 verdicts below are historical findings, not current approval.

## Previous architecture findings

Review 4 leaves one Opus blocker: freeze the caller result before final trace construction, enforce
one caller-outcome record per request, and define recovery eligibility/coordination so a late writer
cannot contradict the returned result or race recovery. Checkpoint A source implementation is complete; initial acceptance found required repairs.
See `reviews/STAGE_300_OPUS_DESIGN_REVIEW_4_2026-10-11.md`; Fable's separate approval and material
implementation notes are adjacent. Renewed fresh dual approval must cover the revised exact artifact.

Before A, also pin all four mandatory positive ceiling classes, truly global daily bucket identity,
authorization references/duplicate-grant protection, exclusive operator-write locks, the local intent
provider's existing unparseable behavior, identity-based local exemption, and the minimal offline
compiling evaluation CLI at A. Preserve per-bucket conservative bounds in any batch reconciliation;
aggregate invoice allocation alone must never understate a campaign/session bucket's charge.

Owner exception 2026-10-11: for checkpoint A's native Sol acceptance reviewer session (including bounded re-review of these findings),
explicit `gpt-6.1-sol`/`xhigh` configuration is sufficient model evidence. Actual response-model
attestation is unavailable. This does not authorize implementation acceptance or extend the
exception to other checkpoints. Replacement clean assessments of this checkpoint use the same owner grant. Initial acceptance reports and receipts are preserved under
`reviews/STAGE_300_CHECKPOINT_A_*_INITIAL_2026-10-11.md` and
`reviews/STAGE_300_CHECKPOINT_A_INITIAL_RECEIPTS_2026-10-11.json`. Required repairs: absolute DB
deadlines, stored deadline drift, unresolved batch holds, and repeated higher settlement evidence.

Repair 1 fixed all four initial counterexamples; full validation passed (1661 unit, 128 integration,
45 E2E). Fresh clean assessments after a handoff peer-label disclosure: Sol FAIL, Opus PASS on
manifest `d4f97d28…8b442`. Required repair 2: enforce stored finalizer cutoff throughout persistence
and retain unknown COMMIT classification for ambiguous SQLSTATE errors. No dependent work.

Repair 2 accepted after both independent reviews; historical FAIL/PASS reports remain unchanged.
Source hashes were rechecked before updating this administrative status. Native Sol configuration
exception covers this checkpoint A assessment and its replacement clean session/bounded re-review,
not later checkpoints. No dependent implementation may modify accepted accounting scope without
renewed review of that affected scope.
