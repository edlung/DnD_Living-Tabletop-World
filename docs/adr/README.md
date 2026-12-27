# Architecture Decision Records

ADRs record material decisions and their tradeoffs. One decision per file: `NNNN-kebab-title.md`, numbered sequentially, created from [`0000-template.md`](0000-template.md).

## When to write one

- A material technical choice that later stages build on (tooling, persistence, boundaries, runtime). Builders choose the smallest reversible option consistent with `ARCHITECTURE_INVARIANTS.md` and record alternatives.
- Any product-semantics decision scheduled in `docs/IMPLEMENTATION_PREREQUISITES.md` (temporal/undo, ruleset, authoring validation).
- Any proposed change to an architecture invariant or material architecture contract.

## Authority and status

| Status               | Meaning                                                                                                                                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Proposed`           | Written, not in force. Product decisions and invariant changes stay here until the project owner approves.                                                                                                                                       |
| `Accepted`           | In force. Technical decisions within a work order's scope may be accepted by the builder; the owner may revisit them. Product decisions and invariant changes are accepted **only** by the project owner, with the approval recorded in the ADR. |
| `Superseded by NNNN` | Replaced; kept for history.                                                                                                                                                                                                                      |
| `Rejected`           | Considered and declined; kept for history.                                                                                                                                                                                                       |

Never mark a product decision or invariant change `Accepted` on the owner's behalf. Accepted ADRs are not edited in substance; supersede them with a new ADR.

## Index

| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted (technical) |
| [0002](0002-toolchain-and-workspace.md) | Toolchain and workspace layout | Accepted (technical) |
| [0003](0003-persistence-and-migrations.md) | PostgreSQL access and forward-only SQL migrations | Accepted (technical) |
| [0004](0004-module-boundaries.md) | Module boundaries and dependency direction | Accepted (technical) |
| [0005](0005-server-runtime-foundations.md) | Server runtime foundations: config, logging, HTTP | Accepted (technical); HTTP part superseded by 0009 |
| [0006](0006-temporal-model-and-undo.md) | Temporal model, canonical history, and undo | Accepted (owner-approved product decision) |
| [0007](0007-world-kernel-model-and-event-store.md) | World Kernel model, command pipeline, and event store | Accepted (technical) |
| [0008](0008-knowledge-boundary.md) | Knowledge records, scopes, and perspective boundary | Accepted (owner-approved product decision) |
| [0009](0009-http-api-and-dev-authentication.md) | HTTP API framework, development authentication, response hygiene | Accepted (technical) |
| [0010](0010-memory-and-temporal-retrieval.md) | Memory, sessions, impossible memories, and temporal retrieval | Accepted (owner-approved product decision) |
| [0011](0011-ruleset-srd-5-2.md) | Ruleset: SRD 5.2.1 subset for the Ravenford slice | Accepted (owner-approved product decision) |
| [0012](0012-context-engine.md) | Context Engine: perception, entity context, actions, legality, relevance | Accepted (owner-approved product decision) |
| [0013](0013-investigation.md) | Investigation: player actions, clues, disclosure, hypotheses | Accepted (owner-approved product decision) |
| [0014](0014-contradictions-and-epistemic-integrity.md) | Contradictions, claims, and valid knowledge transitions | Accepted (owner-approved product decision) |
| [0015](0015-combat-engine.md) | Combat Engine: encounters, turns, attacks, spells, 0 HP | Accepted (owner-approved product decision) |
| [0016](0016-reaction-engine.md) | Reaction Engine: reaction windows and Counterspell | Accepted (owner-approved product decision) |
| [0017](0017-ai-gateway.md) | AI Gateway: providers, capability routing, scoped context, proposals, traces | Accepted (owner-approved product decision) |
| [0018](0018-ai-authoring.md) | AI authoring: proposals, validation, confirmation, commit, and undo | Accepted (owner-approved product decision) |
| [0019](0019-continuity-engine.md) | Continuity Engine: conflicts, explanations, options, relationships, lore claims | Accepted (owner-approved product decision) |
| [0020](0020-npc-intelligence.md) | NPC intelligence: scoped dialogue, guarded disclosure, Insight, monster turns | Accepted (owner-approved product decision) |
| [0021](0021-ai-relevance.md) | AI relevance: ranking already-computed context actions | Accepted (owner-approved product decision) |
| [0022](0022-asset-identity.md) | Asset identity: references, variants, generation, lineage, and visibility | Accepted (owner-approved product decision) |
| [0023](0023-world-visual-state.md) | World visual state: weather, day phases, and how things looked at a time | Accepted (owner-approved product decision) |
| [0024](0024-chronicle.md) | Chronicle: chapters from memories, traced prose, suggestions, and flashbacks | Accepted (owner-approved product decision) |
| [0025](0025-ravenford-integration.md) | Ravenford integration: semantics ledger, quest projection, scenario suite | Accepted (owner-approved product decision) |
| [0026](0026-ux-foundation.md) | Player/DM UX foundation, scoped sessions/sheets, browser lifecycle | Accepted (technical) |
| [0027](0027-world-as-interface.md) | World as Interface: object-first exploration, server-listed actions | Accepted (technical) |
| [0028](0028-combat-ux.md) | Combat UX: persistent battlefield, ephemeral options, reactions, DM operations | Accepted (technical) |
| [0029](0029-dm-authoring-ux.md) | DM authoring UX: preview, edit, confirm, cancel, undo with blockers | Accepted (technical) |
| [0030](0030-dm-session-tools.md) | DM session tools: time and weather, Chronicle and flashback, performing an NPC | Accepted (technical) |
| [0031](0031-play-language.md) | Play language: a campaign speaks one language; Russian Ravenford | Accepted (owner-approved product decision) |
| [0032](0032-live-ai.md) | Live AI: current-model adapters, per-capability routes, spending ceiling | Accepted (technical) |
| [0033](0033-live-session.md) | Live session: scoped change signal, presence, DM substitution, DM history | Accepted (owner product decision Q9; technical) |
| [0034](0034-visual-language.md) | Visual language: owner concepts, GPT-made art, scene-first client | Accepted (owner product decision Q8; technical) |
| [0035](0035-images.md) | Images: OpenAI via OpenRouter in play, curated set, purposes, PostgreSQL storage | Accepted (owner product decision Q6; technical) |
| [0036](0036-production-sign-in.md) | Production sign-in: single-use DM invitations and a cookie session | Accepted (owner product decision Q4; technical) |
| [0037](0037-deployment.md) | Deployment: one Compose project behind Caddy, verified locally | Accepted (owner product decision Q10; technical) |
| [0038](0038-ai-campaign-workshop.md) | AI campaign workshop: private revisions, scenario/visual preview, unlimited monetary policy, confirmed bootstrap | Accepted by owner disposition `reviews/STAGE_370_OWNER_DISPOSITION_2026-10-30.json`; reviewed proposal bytes frozen |
| [0039](0039-item-possession.md) | Item possession: catalog, carriers and in-play item actions | Accepted (owner product decision 2026-10-31; technical) |
| [0040](0040-table-dice.md) | Dice at the table: server rolls, a table log, 3D dice in the client | Accepted (owner-delegated product decision 2026-11-01) |
| [0041](0041-accounts.md) | Accounts: a login that holds a person's seats | Accepted (owner-delegated product decision 2026-11-02) |
| [0042](0042-table-display.md) | The table display and the table's join link | Accepted (owner-delegated product decision 2026-11-02) |
| [0043](0043-dm-screen.md) | The DM's screen: the DM's hand, a running fight, the session | Accepted (owner-delegated product decision 2026-11-02) |
| [0044](0044-online-play.md) | Online play and the player's companion | Accepted (owner-delegated product decision 2026-11-02) |
| [0045](0045-conditions-and-actions.md) | Conditions and actions: the SRD 5.2.1 rules of play | Accepted (owner-delegated product decision 2026-11-02) |
| [0046](0046-reactions-beyond-counterspell.md) | Reactions beyond Counterspell: opportunity attacks, attack reactions, rerolls | Accepted (owner-delegated product decision 2026-11-02) |
| [0047](0047-weapons.md) | Weapons: properties, masteries, unarmed strikes, two weapons, ammunition | Accepted (owner-delegated product decision 2026-11-02) |
| [0048](0048-hit-points.md) | Hit points: temporary, a lowered maximum, resistances, knocking out, objects | Accepted (owner-delegated product decision 2026-11-02) |
| [0049](0049-space-and-movement.md) | Space and movement: size, squeezing, speeds, height, jumping, falling, mounts, water | Accepted (owner-delegated product decision 2026-11-02) |
| [0050](0050-the-world-around.md) | The world around: light and sight, rests by the full rules, hazards, armor | Accepted (owner-delegated product decision 2026-11-02) |
| [0051](0051-srd-data.md) | The SRD data: import, attribution, catalogs, mechanics | Accepted (owner-delegated product decision 2026-11-02) |
| [0052](0052-spells-as-data.md) | Spells as data: the SRD's spells cast through the World Engine | Accepted (owner-delegated product decision 2026-11-02) |
| [0053](0053-monsters-as-data.md) | Monsters as data: the SRD's stat blocks in the World Engine | Accepted (owner-delegated product decision 2026-11-02) |
| [0054](0054-items-as-data.md) | Items as data: the SRD's equipment and magic items in a campaign's catalog | Accepted (owner-delegated product decision 2026-11-02) |
| [0055](0055-rules-reference-and-toolbox.md) | The rules reference, the Gameplay Toolbox, the Russian rules text and the catalogs' art | Accepted (owner-delegated product decision 2026-11-02) |
| [0056](0056-characters-from-the-srd.md) | Characters from the SRD: classes, origins, feats, creation and advancement | Accepted (owner-delegated product decision 2026-11-02) |
| [0057](0057-encounters-maps-loot.md) | Encounters, maps and loot: the DM's board, the world map, treasure and trade | Accepted (owner-delegated product decision 2026-11-03) |
| [0058](0058-campaign-content.md) | Campaign content: the DM's editors, handouts and tables, the starter adventure | Accepted (owner-delegated product decision 2026-11-03) |
| [0059](0059-atmosphere.md) | Atmosphere: the table's sound and the screen's moments | Accepted (owner-delegated product decision 2026-11-04) |
| [0060](0060-voice.md) | Voice at the table: WebRTC between screens, the server only introduces | Accepted (owner-delegated product decision 2026-11-04; the relay's ports are the owner's) |
| [0061](0061-local-mode.md) | Local mode: the server on the DM's laptop, a campaign moving between servers | Accepted (owner-delegated product decision 2026-11-04; the home network and a move are the owner's acts) |
| [0062](0062-account-privacy.md) | A person's data: the privacy notice, a copy of it, deleting the account | Accepted (owner-delegated product decision 2026-11-04) |
| [0070](0070-native-apps.md) | Native apps: a shell around the server's client (0045–0069 kept for the rules program) | Accepted (owner product decision 2026-11-02; owner-delegated details) |
| [0071](0071-memory-and-ritual.md) | Memory and ritual: what an evening leaves and how the next one opens | Accepted for §1–4 (owner's words of 2026-11-15) |
| [0072](0072-keepsakes.md) | Keepsakes: what a campaign leaves when the evenings are over | Accepted for §1–2 (owner's words of 2026-11-15 and 2026-11-16; §2 is the session's draft); later sections by their stages |
| [0073](0073-table-ideas.md) | Ideas from other tables: ten small things around play, one section a stage | Accepted for §1–10 (the owner's word of 2026-11-16, quoted as relayed; every point is the session's default) |
| [0074](0074-dm-book.md) | The DM's book: a campaign's text as a book beside its packages and a book as the DM's screen, one section a stage | Accepted for §1–§4 (the owner's words of 2026-11-22; points marked (S) and all of §2–§4 are the session's) |
| [0075](0075-book-interface.md) | The whole interface as a book: five books from one engine, parts as the navigation, replaced at once, one section a stage | Accepted for §1 (the owner's words of 2026-11-23; points marked (S) are the session's) |
| [0076](0076-offline-table.md) | The offline table: a local product with no server — the DM's book, the TV as the DM's second screen, dice for the DM and the table, the player's card | Proposed (the direction is the owner's word of 2026-11-29; details await his acceptance of the Stage 1200 demo) |
| [0077](0077-table-relay.md) | Players' rolls on the TV over a relay | Accepted (the owner's «вариант 1» of 2026-11-30) |
| [0078](0078-table-fight.md) | The fight at the table, worked through | Accepted (the owner's answers of 2026-12-01) |
| [0079](0079-hero-card-at-the-table.md) | The hero's card at the table: hit points by a number, rests, class features, inspiration, the link | Accepted (the owner's «Делать сейчас» of 2026-12-01; details the session's) |
| [0080](0080-belongings-conditions-pause.md) | The hero's belongings and conditions, the table's pause, awake screens | Accepted (the owner's «И то и другое» of 2026-12-01; details the session's) |
| [0081](0081-book-search-and-notes.md) | Search in the DM's book, notes in the margins | Accepted (the owner's choice of 2026-12-01; details the session's) |
| [0082](0082-evening-log-and-pace.md) | The evening's log, «в прошлый раз», the pace | Accepted (the owner's choice of 2026-12-01; details the session's) |
| [0083](0083-night-type-table-sound.md) | The night page, the large type, the table's sound | Accepted (the owner's choice of 2026-12-01; details the session's) |
| [0084](0084-dm-conditions-to-cards.md) | The DM's conditions on the player's phone | Accepted (the owner's choice of 2026-12-01; details the session's) |
| [0085](0085-subclass-on-the-card.md) | The subclass on the card | Accepted (the owner's «выполняй 1-3» of 2026-12-02; details the session's) |
| [0086](0086-path-through-the-evenings.md) | The path through the evenings | Accepted (the owner's «выполняй 1-3» of 2026-12-02; details the session's) |
| [0087](0087-print-to-paper.md) | Printing to paper | Accepted (the owner's «выполняй 1-3» of 2026-12-02; details the session's) |
| [0088](0088-the-book-keeps-the-heroes.md) | The table's book keeps a copy of each hero's state | Accepted (the owner's «Да, делай 1, 2, 3, 10» of 2026-12-02; details the session's) |
| [0089](0089-mending-a-fight.md) | Mending a fight: the DM's steps can be taken back | Accepted (the owner's word of 2026-12-02 for the list of weak places; details the session's) |
| [0090](0090-spells-on-the-card.md) | Spells on the card: a class's standard set beside the book's own | Accepted (the owner's word of 2026-12-02 for the list of weak places; details the session's) |
| [0091](0091-hero-name-and-level-from-the-dm.md) | A hero's name and the table's level are the DM's, and reach the phones | Accepted (the owner's word of 2026-12-02 for the list of weak places; details the session's) |
| [0092](0092-tv-on-another-device.md) | A TV on another device follows the book over the relay | Accepted (the owner's word of 2026-12-02 for the list of weak places; details the session's) |
| [0093](0093-an-evening-is-begun-and-ended.md) | An evening is at the table: it is begun and ended, and reading is not logged | Accepted (the owner's «Делай 5, 6, 7, 14» of 2026-12-02; details the session's) |
| [0094](0094-copies-of-the-state-and-a-word-of-an-update.md) | The device keeps copies of the table's state, the book keeps its place by name, and a page says when it was replaced | Accepted (the owner's «Делай 5, 6, 7, 14» of 2026-12-02; details the session's) |
| [0095](0095-the-books-word-to-the-cards.md) | The book's word to the cards: one route for small messages, and the fight's turn the first of them | Accepted (the owner's «Да» to queue 1 of 2026-12-02; details the session's) |
| [0096](0096-the-dm-hands-a-player-and-asks-a-phone.md) | The DM hands one player a thing and asks a phone for a roll | Accepted (the owner's «Да» to queue 1 of 2026-12-02; details the session's) |
| [0097](0097-whose-phone-holds-a-hero.md) | Whose phone holds a hero: a status says its device, and a player's device remembers its heroes | Accepted (the owner's «Да» to queue 1 of 2026-12-02; details the session's) |
| [0098](0098-a-books-groups-of-players.md) | A book's groups of players: a group is the book under another name | Accepted (the owner's «приступай к следующему этапу» of 2026-12-02; details the session's) |
| [0099](0099-the-table-is-told-of-its-evenings.md) | The table is told of its own evenings: words on the TV and a chronicle on paper | Accepted (the owner's «Да, слить и дальше» of 2026-12-02; details the session's) |
| [0100](0100-the-floor-under-the-card-and-the-tv.md) | The floor under the card and the TV: which old browsers open them, and how the build keeps it | Accepted (the owner's «следующий этап?» of 2026-12-02; details the session's) |
| [0101](0101-who-plays.md) | Who plays: a hero's gender, the three a book offers first, and the DM's pick | Accepted (the owner's answers on queue 3 of 2026-12-02; details the session's) |
| [0102](0102-a-heros-build.md) | A hero's build: armour, weapons, abilities and skills named beside the editions | Accepted (the owner's answers on queue 3 of 2026-12-02; details the session's) |
| [0103](0103-a-books-plan-of-levels.md) | A book's plan of levels: every evening has its level, and an ending says when to rise | Accepted (the owner's answers on queue 3 of 2026-12-02; details the session's) |
| [0104](0104-a-books-fights-are-counted.md) | A book's fights are counted for the party that plays them | Accepted (the owner's answers on queue 3 of 2026-12-02; details the session's) |
| [0105](0105-a-new-class.md) | A new class: how a class beyond the four comes into the books, and the Barbarian first | Accepted (the owner's answers on queue 3 of 2026-12-02; details the session's) |
| [0106](0106-what-a-device-tells-of-an-evening.md) | What a device tells of an evening: the diary, and the check of a device | Accepted (the owner's «Делай 1 и 2» of 2026-12-03; details the session's) |
| [0107](0107-a-class-chosen-at-the-table.md) | A class chosen at the table | Accepted (the owner's «3–7» of 2026-12-03; details the session's) |
| [0108](0108-the-spellcasters-comforts.md) | The spellcasters' comforts: a higher slot's roll, and the Font of Magic by presses | Accepted (the owner's «3–7» of 2026-12-03; details the session's) |
| [0109](0109-a-table-kept-by-a-code.md) | A table kept by a code on the site's server | Accepted (the owner's «3–7» of 2026-12-03; details the session's) |
| [0110](0110-a-scene-as-a-script.md) | A scene as a script | Accepted (the owner's «Сценарий по шагам», «Сначала образец» of 2026-12-06; sample on evening one of the lighthouse) |
| [0111](0111-what-the-playtest-changed.md) | What the playtest changed between the book and the cards | Accepted (the owner's «Чини 1–11» of 2026-12-09; the words and the per-book death-save setting the session's) |
| [0112](0112-the-playtests-second-part.md) | What the playtest's second part changed in what the book, the cards and the TV say | Accepted (the owner's «Да, сливай» of 2026-12-09 after «дальше по плану», read by the session as findings 12–28) |
| [0113](0113-bards-and-druids-widely.md) | Bards and Druids widely, a Warlock for a book of any age | Proposed (the owner's «без ограничений по возрасту» and «Добавить широко» of 2026-12-10) |
| [0114](0114-a-heros-own-path.md) | A hero's own path, in every book: two paths, a pact for every two heroes | Proposed (the owner's «Нужно сделать это для всех кампаний» of 2026-12-14) |
| [0115](0115-a-book-for-one-player.md) | A book one player can play: a hero alone or with a companion the DM leads, or a table of three | Proposed (the owner's «Сделай, только добавь мужского персонажа - игрока» of 2026-12-20) |
| [0116](0116-a-player-leads-the-own-figure.md) | A player leads the own figure: the board on the phone, and one new word to the book | Proposed (the owner's «Да, берём» and «Продолжаем разработку» of 2026-12-23; details the session's) |
| [0117](0117-the-table-is-laid-before-the-first-word.md) | The table is laid before the first word: the heroes' cards on the TV | Proposed (the owner's «…удобства и понимания…» of 2026-12-23; details the session's) |
| [0118](0118-the-grimoire-keeps-itself.md) | The master's book keeps itself for play without a network | Proposed (the owner's «Использование портала должно быть приятным…» of 2026-12-23; details the session's) |
| [0119](0119-the-book-plays-for-whoever-has-no-phone.md) | The book plays whole for whoever has no phone, and tells a phone what the table saw | Proposed (the owner's «…"Вылизываем" и "полируем" продукт» of 2026-12-23; details the session's) |
| [0120](0120-the-masters-book-is-the-client.md) | The Master's Book is the only page of the client; one worker keeps it; the present page leaves | Accepted (the owner's «Делаем основной» of 2026-12-23; details the session's) |
| [0121](0121-a-fight-the-book-did-not-foresee.md) | The master lays a fight of the table's own from the book's fields and creatures, counted for the heroes | Proposed (the owner's question of 2026-12-24 whether the product is complete; details the session's) |
| [0122](0122-heroes-of-the-tables-own.md) | A hero of the table's own sits among the book's; the heroes of a finished story go on to the next book | Accepted (the owner's «Да, делай» of 2026-12-24; details the session's) |
| [0123](0123-a-hero-chooses-how-they-grow.md) | At the fourth level and later ones a hero chooses points of abilities or a feat, on the phone or by the master; heroes no book knows have a path of their own | Proposed (the owner's «Продолжаем развивать проект» of 2026-12-24; details the session's) |
| [0124](0124-a-story-of-the-masters-own.md) | A blank book the master writes on its own pages with the library's painted places, people, creatures and boards; every screen plays it as any other book | Accepted (the owner's answer «Своя история» of 2026-12-24; details the session's) |
| [0125](0125-the-light-of-the-table.md) | The TV's light, shadows and relief are worked out from the pictures themselves; the TV is told that a blow landed, never how hard | Accepted (the owner's answer of 2026-12-24; details the session's) |
| [0127](0127-how-many-foes.md) | How many foes suit each number of heroes, rolled with dice: three foes for four heroes, a crowd one fewer than the party, one key one person at every size | Accepted (the owner's request of 2026-12-25; details the session's) |
| [0128](0128-a-book-for-these-players.md) | What a master reads to choose a book for the people who will sit down: the tables each plays best at, whom it suits, when to take another | Accepted (the owner's request of 2026-12-27; details the session's) |
| [0129](0129-a-find-is-shown.md) | The master shows a painted find or a thing of the story to the table: it fills the middle of the TV's altarpiece, and a find's name stays with the master | Accepted (the owner's request of 2026-12-27; details the session's) |

Pending product decisions for later stages are tracked in `docs/IMPLEMENTATION_PREREQUISITES.md` and have no ADR yet. The temporal/undo decision is ADR 0006; minimum authoring validation (Stage 110) is ADR 0018; the Stage 120 continuity checks, relationships, and lore are ADR 0019; Stage 130's NPC dialogue, disclosure, Insight, and monster suggestions are ADR 0020; Stage 140's AI relevance is ADR 0021; Stage 150's asset identity is ADR 0022; Stage 160's world visual state is ADR 0023; Stage 170's Chronicle is ADR 0024; Stage 180's Ravenford integration and quest projection is ADR 0025; Stage 200's UX foundation is ADR 0026; Stage 210's object-first exploration is ADR 0027; Stage 220's combat UX is ADR 0028; Stage 230's DM authoring UX is ADR 0029; Stage 240's DM session tools are ADR 0030; Stage 290's play language is ADR 0031; Stage 300's live AI is ADR 0032; Stage 310's live session is ADR 0033; Stage 320's visual language is ADR 0034; Stage 340's production sign-in is ADR 0036; Stage 330's images are ADR 0035; Stage 350's deployment is ADR 0037; Stage 460's item possession is ADR 0039; Stage 510's table dice is ADR 0040; Stage 600's accounts are ADR 0041; Stage 610's table display is ADR 0042; Stage 620's DM screen is ADR 0043; Stage 670's encounters, maps and loot are ADR 0057; Stage 680's campaign content is ADR 0058; Stage 690's atmosphere is ADR 0059; Stage 695's voice is ADR 0060; Stage 697's local mode is ADR 0061; Stage 699's account privacy is ADR 0062; Stage 700's native apps are ADR 0070.
