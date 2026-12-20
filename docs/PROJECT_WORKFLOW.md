# Current delivery workflow

Updated 2026-10-15. The owner's current AGENTS instructions take precedence over older process banners.

## Game releases from 2026-12-21

The owner requires every new playable version on the existing VPS. This supersedes earlier local-only delivery and ZIP requirements for this game. Build archives only on explicit request. The local build, CI and tests must never deploy.

1. Build with `pnpm --filter @ltw/web run build` and test with `pnpm run offline:check`.
2. Publish the verified Lighthouse web files at [the existing game](https://ltw.vardahei.tech/lighthouse/). The static site on `vardahei-vps` uses `/opt/ltw-table/current` and a versioned release under `releases/`. Only `lighthouse/` belongs to this edition. Preserve the shelf, other campaigns, existing downloads and relay. Keep the previous release available for rollback. A matching live version needs no redeployment.
3. Run `pnpm run offline:check:vps` against the public URL. Report the live release, link and result. If publication or verification fails, report the actual running version and the blocker.

## Current request — offline tabletop demo, updated 2026-12-20

The owner's current brief centres play on a local campaign book, a second display for the table, private and public 3D dice, and a player's illustrated character sheet. The playable demonstration uses the complete Lighthouse campaign. Scope and verification are in `work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md`. The desktop web build includes a file-only edition and an optional local network launcher.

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

On 2026-12-12 the owner requested the motion-first interface as the default offline edition for all three windows. The [portable packages](design/offline-table/README.md) use the existing offline saves. The earlier design preview keeps a separate storage prefix.

The owner requested all 17 items of the [offline repair plan](OFFLINE_FIX_PLAN_2026-12-12.md). That work included the local backup format and the separate network build for tests and the proxy. The original repair plan covered local work only.

The follow-up [interface review](../reports/OFFLINE_INTERFACE_REVIEW_2026-12-12.md) covers the book, sheet and TV. The same offline work order includes all four groups of changes. See [checks and remaining physical trials](../reports/OFFLINE_INTERFACE_UPDATE_2026-12-12.md).

The owner requested a complete simulated playthrough with the DM and three players, fixes and another run. The [session record](../reports/OFFLINE_PLAYTHROUGH_2026-12-12.md) distinguishes browser results from human play acceptance. The scope remains the two portable editions.

The follow-up to the simulated game covers [shared rolls](../reports/OFFLINE_SHARED_ROLLS_2026-12-12.md) under the same work order. A displayed sheet check can be used once in the current scene with explicit DM confirmation. Private throws, difficulty and the decision remain local to their respective windows.

The [offline hero paths](../reports/OFFLINE_HERO_PATHS_2026-12-13.md) of 2026-12-13 add optional character arcs, choices earned through play and agreements within the crew under the same offline work order. Personal moves and agreements use version 6 of the respective role's backup. The party stays at level 3.

The [offline council pass](../reports/OFFLINE_COUNCIL_2026-12-12.md) of 2026-12-12 links proposals, trials and personal consequences in chapters IX–XII. Book version 5 contains a DM-recorded plan. Confirmed standard endings reuse the existing chapter XI link. Earlier saves without a plan and player editions keep their formats. Table acceptance remains with the owner.

The [offline campaign follow-up](../reports/OFFLINE_DEPTH_2026-12-12.md) of 2026-12-12 continues the [same work order](../work-orders/OFFLINE_TABLE_DEMO_2026-11-29.md). The DM confirms every consequence and keeps route, party, relationship and duration notes locally. Player sheets can exchange inventory in one profile. Version 4 adds role-specific records and accepts earlier formats for each role. Human table acceptance remains pending.

The owner requested all ten [live table improvements](../reports/OFFLINE_EVENING_2026-12-12.md) after the health pass. The same offline work order covers the DM desk, evenings, player notebooks, public display and recovery. Version 3 keeps the new role-specific records. Existing copies still open.

The [health follow-up](../reports/OFFLINE_HEALTH_2026-12-12.md) adds DM-only encounter records and per-actor undo to the offline demo. Book backups use version 2 when they contain changed encounter health and version 1 otherwise. Player backups still use version 1. A zero total leaves the turn and its consequences to the DM.

## Earlier request — the DM's book, 2026-11-22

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
