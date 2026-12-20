# Living Tabletop World

Очная ролевая игра с книгой мастера, личным листом героя и телевизором для общего стола. В демо «Маяк Между Ветрами» доступны 12 глав и 36 сцен.

## Открыть демо

Откройте [стол мастера](https://ltw.vardahei.tech/lighthouse/index.html) или [лист игрока](https://ltw.vardahei.tech/lighthouse/player.html) в браузере. Общий экран открывает мастер из книги. Сохранения с диска переносятся через «Сохранения» → «Открыть файл».

Для подключения разных устройств по коду используйте [режим игры по Wi-Fi](docs/design/offline-table/README.md#игра-по-wi-fi).

- **Мастеру.** Нажмите «Читать сцену» для текста вслух или «За ширмой» для подсказок и проверок. Золотые метки открывают персонажа и раздатку. В «Главах» есть оглавление всех 36 сцен, в «Журнале» сохраняются решения группы.
- **Телевизор.** Подключите его как второй дисплей. Откройте «Экран стола», выберите кадр, нажмите «Показать на ТВ», перенесите открывшееся окно и разверните его кнопкой «Во весь экран».
- **Игроку.** «Лист игрока» в книге открывает карточку в отдельном окне того же стола. Нажатие на характеристику бросает личный d20. В «Кубиках» можно выбрать модификатор и общий показ. На отдельном устройстве карточка и броски работают самостоятельно.

Стрелки ← и → меняют сцену. Закладка рядом с кнопкой «За ширмой» сохранит место чтения. Значок ветра приостанавливает движение, звук включается отдельно. [Снимки экранов и инструкция к изданию](docs/design/offline-table/README.md).

Для сборки из репозитория выполните `pnpm --filter @ltw/web run build`. Открывайте `apps/web/build/index.html` или `apps/web/build/player.html`. Для локального предпросмотра используйте `pnpm dev:web`. Демо также запускается командой `pnpm lighthouse:play`.

## История серверной версии и инструменты разработки

AI-native tabletop RPG platform where the world is the interface. Product and architecture authority lives in the root documents: `PRODUCT_BLUEPRINT.md`, `ARCHITECTURE.md`, `ARCHITECTURE_INVARIANTS.md`, `RAVENFORD_SPEC.md`. Development proceeds in gated stages (`EXECUTION_PLAN.md`, `AGENT_WORKFLOW.md`, `work-orders/`).

**Current state:** Stages 0–240 are implemented and Astra Gates 01–05 passed (Gate 05 at retest 2, `reviews/ASTRA_GATE_05_RETEST_2.md`). Stage 250 prepared a release candidate, tagged `v0.1.0-rc.1`, that is **not released** (`docs/RELEASE_CANDIDATE.md`, `reports/STAGE_250_RELEASE.md`). The alpha phase in `EXECUTION_PLAN.md` (Stages 290–360 and Gate 06) leads to a closed alpha with real people, in Russian, and then to the v0.1 release; its first stage, 290, requires separate owner authorization. Capabilities so far:

- **World Kernel:** campaign event stream, World Engine, replay, audit, undo.
- **Knowledge Boundary:** typed records in WORLD_TRUTH, DM, PUBLIC, PARTY, CHARACTER, and NPC scopes, with perspective-scoped projections. Passed Astra Gate 01.
- **Memory:** memories and sessions, rejection of impossible memories, and scoped recall over world time. Passed Astra Gate 02.
- **Rules:** deterministic SRD 5.2.1 slice rules (`@ltw/rules`, ADR 0011) — range, spell slots, action economy, Counterspell, Concentration, movement, attacks, checks — plus Elowen's canonical sheet.
- **Context Engine:** perception and the context of a selected entity for an acting character — whitelisted visible state, contextual actions, legality from the rules, deterministic relevance (`@ltw/context`, ADR 0012).
- **Investigation:** players move, ask NPCs, examine evidence (rules-resolved checks), and form hypotheses. Clues and NPC disclosure are DM data; hypotheses never become facts (ADR 0013).
- **Contradictions:** DM-authored claims let the engine deterministically surface conflicting accounts (Mira vs Thorne) in the scope that sees both, without deciding who is lying. Records never change type; facts come only from DM authoring (ADR 0014). Context, investigation, and contradictions passed Astra Gate 02.
- **Combat:** deterministic encounters on a 5-ft battlefield — initiative, turns and action economy, movement with difficult terrain, cover, weapon and spell attacks, Fireball (allies included), conditions, death saves, the Old Trade Road goblins. Every roll is recorded, so combat replays and undoes in reverse order (`@ltw/combat`, ADR 0015).
- **Reactions:** a spell someone could counter waits in a canonical reaction window while the encounter pauses; Elowen counters the Goblin Shaman with Counterspell or ignores it, and the DM may close the window. Windows are race-safe, replayable, and undo strictly in reverse (ADR 0016). Opportunity attacks are deferred. Passed Astra Gate 03, together with the combat surfaces.
- **AI Gateway:** provider port and capability routing (an Anthropic adapter, enabled only by `ANTHROPIC_API_KEY`, then a deterministic local provider), context built only from the public directory, structured proposals validated with the World Engine's own command schemas, the owner's fallback policy, and append-only traces. The DM's words become a **proposal** only: nothing is committed (`@ltw/ai`, ADR 0017).
- **AI Authoring:** the DM turns a proposal into an authoring proposal, edits it, previews it, and confirms it. The World Engine applies it as one command or not at all, after checking the owner-approved operations (create, edit, and move NPCs; their own knowledge and its disclosure), each operation's own rules, continuity, and the DM's confirmation against the world at commit. Tomas Reed is the acceptance case. Undo takes the whole commit back, and is refused with the dependents named while anything relies on it (ADR 0018).
- **Continuity Engine:** checks across time, geography, identity, knowledge, relationships, and lore. Impossible history blocks; implausible authoring warns, with an explanation and options the DM may apply as a new revision. NPCs have an attitude toward the party, and lore is compared through claims, including DM claims on world truth that players never meet (ADR 0019).
- **NPC Intelligence:** players talk with NPCs, ask about known topics, show evidence, and read them with Insight (a DC 13 check). The World Engine decides every outcome; Orin tells what he guards once shown the strange symbol, and never his secret. An NPC's reply is phrased, by Anthropic when a key is set or by local templates, from a minimal context holding only what it may say to that speaker now, so no prompt can make it reveal what it was never given. Replies are traced and never canonical. Trade is not available. The DM gets a deterministic suggestion for each monster turn (ADR 0020).
- **AI Relevance:** on request, an AI ranker re-rates which of a selected entity's legal actions matter most now, from what the character knows. It never changes legality or the actions offered, adds no text, and any outage, invalid answer, or timeout (2 s by default) returns the deterministic ranking unchanged (ADR 0021).
- **Asset Identity:** every NPC or location an authoring commit creates gets a visual reference request, and the DM may request references or labelled variants of any entity. A background worker generates them (a deterministic local placeholder; no external image service yet). An image is a candidate until the DM approves it as the entity's canonical reference; replacements are versioned and the lineage is kept. Players see only approved images of what their character knows or sees, with no names or details. A started job holds undo of what it depicts until the DM cancels it or retracts its image (ADR 0022).
- **World Visual State:** the DM sets the weather of a place as a world fact (clear on Day 1, rain over Ravenford on Day 2), and the time of day follows the world clock. Any entity or place can be shown as it looked at any past moment: weather, status, wounds, conditions, and equipment at that time, with the approved image the state calls for (a `rain` or `night` variant, or the reference). Players see what their character knows now or saw then, and details only of what they saw (ADR 0023).
- **Chronicle:** the DM generates a chapter such as *Chapter I — Shadows on the Trade Road* for the party. It is told only from the party's own memories, each entry traced to the events that recorded it and keeping accounts and suspicions marked as such. Prose is written from those entries (by Anthropic with a key, otherwise a deterministic template), cites them, and can never change the world. The system suggests memories for moments the party lived but does not remember (a fight, a return, a new day); the DM decides. Any remembered moment opens as a flashback: the place as it looked then, who was there, the world time, and the words said (ADR 0024).
- **Ravenford, end to end:** the whole slice is played automatically over the HTTP API by the DM and the player, from arrival to Chapter I, and on PostgreSQL across a restart. Each of Ravenford's required commands and events is checked against what implements it. The party's quest log tracks the Missing Caravan from Mira's account to the return, as a projection of what the party knows and did; it is never stored as fact (ADR 0025).
- **HTTP API** with development persona authentication.

Agents: start with [`docs/AI_CONTEXT_MAP.md`](docs/AI_CONTEXT_MAP.md) and the nearest `AGENTS.md`.

## Prerequisites

- Node.js 24 LTS or newer (`.node-version` pins 24 for CI)
- pnpm 11 (`packageManager` in `package.json`; `corepack enable` or `npm i -g pnpm@11`)
- Docker (local PostgreSQL 18 via `docker-compose.yml`, host port 54329)

## Getting started

```bash
pnpm install --frozen-lockfile
pnpm db:up            # start PostgreSQL and wait until healthy
pnpm build
pnpm db:migrate       # bootstrap/upgrade the database schema
pnpm seed:ravenford   # seed the Ravenford kernel fixture (idempotent)
pnpm dev:server       # API on http://127.0.0.1:3000
# In another terminal:
pnpm --filter @ltw/web exec vite --config vite.historical.config.ts
```

Configuration is optional in development: safe defaults point at the docker-compose database. Copy `.env.example` to `.env` to override. Production requires `DATABASE_URL`.

## Player/DM local experience

Open the web client, keep campaign `ravenford`, and enter the development persona token
`dev-player-elowen` or `dev-dm-ravenford` from `fixtures/ravenford/personas.json`.
Tokens are entered explicitly and live only in memory. These personas are for local
development; the client shows their form only when the server has no production sign-in.

With production sign-in (`AUTH_MODE=invitations`, `PUBLIC_ORIGIN` set to the address the
browser opens, `LTW_TRUST_PROXY`; ADR 0036) nobody types a token: the DM opens the link that
`pnpm auth:operator dm-invite` prints, and invites players from the **Players** sheet of the
DM view (each link is shown once and works once); a player opens the link and is at the table.
**Sign out** asks first: coming back takes a new invitation.

Pick a location, then select people and objects in the scene: contextual options are
the server's, and the client submits only the commands it lists. Players explore,
investigate, fight (battlefield, Fireball preview, Counterspell/Ignore), and read the
Chronicle with flashbacks. The DM can add an NPC in natural language (preview, edit,
confirm, cancel, undo), perform an NPC, run encounters, move time and weather, and
write Chronicle chapters; the DM can preview the Player View. **Refresh world**
discards the current projection and reloads it; **Leave session** clears the session.
See [`docs/RELEASE_CANDIDATE.md`](docs/RELEASE_CANDIDATE.md) for the release candidate.

`LTW_API_TARGET` overrides the API proxy target of the historical Vite configuration.

Install the browser once with `pnpm exec playwright install chromium`, then run
`pnpm test:e2e`. The test suite owns isolated API/Vite servers on ports 4311/4310 (development
personas) and 4313/4312 (production sign-in) and uses a real seeded in-memory World Engine. It
requires no database or external AI.

## Commands

| Command | Purpose |
|---|---|
| `pnpm install --frozen-lockfile` | Reproducible install from `pnpm-lock.yaml` |
| `pnpm format` / `pnpm format:check` | Prettier write / check |
| `pnpm lint` | ESLint (type-aware, module boundaries), zero warnings allowed; runs with a 4 GB heap, which type-aware linting needs on machines with 8 GB of memory or less |
| `pnpm typecheck` | Strict TypeScript over sources, tests, scripts |
| `pnpm context-budget` | Fails if any active source/test/stylesheet file exceeds 700 lines (warns above 500) |
| `pnpm test` | Unit tests (no external services) |
| `pnpm test:integration` | Integration tests; needs PostgreSQL (`pnpm db:up`) |
| `pnpm test:e2e` | Browser/API journeys; install Playwright Chromium first |
| `pnpm eval:ai` | Explicit live-provider evaluation; excluded from validation/CI. Requires an authorized stored spending policy and registered evaluation run. The owner's unlimited monetary policy retains accounting and explicit live-run authorization; see `docs/PROJECT_WORKFLOW.md`. |
| `pnpm auth:operator dm-invite --campaign <id> --expires-hours <n>` | Prints the DM's single-use sign-in link for a campaign (`AUTH_MODE=invitations`, `PUBLIC_ORIGIN`; ADR 0036); the only way to DM access in production |
| `pnpm workshop:operator invite --expires-hours <n> --authorization-source <reference>` | Creates a workshop owner and prints its single-use `/workshop/join` link once; optional `--owner <uuid>` grants access to an existing owner's drafts. Requires invitation mode and `PUBLIC_ORIGIN`. |
| `pnpm workshop:operator revoke --owner <uuid> --authorization-source <reference>` | Revokes the owner's workshop sessions and pending invitations; campaign membership and cookies remain independent. |
| `pnpm ai:operator monetary-policy-set --scope text --account <id> --mode unlimited --owner <owner> --authorized-on <YYYY-MM-DD> --authorization-source <reference>` | Records explicit unlimited monetary policy for the text billing account; eligibility and usage accounting remain. Use `--scope images` without `--account` for the installation's image ledger. |
| `pnpm ai:operator preparation-grant --approval <id> --workshop-owner <uuid> --enable --owner <owner> --authorized-on <YYYY-MM-DD> --authorization-source <reference>` | Explicitly grants an independently invited workshop owner preparation usage of the selected approval. Requires the account's stored UNLIMITED policy; `--disable` revokes the grant. Configure the existing verified model in the `campaign-preparation` route; no fake play session or local-generated substitute. |
| `pnpm ai:operator monetary-policy-status --scope images` | Shows the selected policy. Use `--scope text --account <id>` for text. Historical finite ceilings remain stored; `--mode finite` restores their enforcement explicitly. |
| `pnpm dev:web` | Offline edition preview on this computer |
| `pnpm build` / `pnpm clean` | Compile all projects and bundle the web app / remove TypeScript outputs |
| `pnpm db:up` / `pnpm db:down` | Start / stop local PostgreSQL |
| `pnpm db:migrate` | Apply pending SQL migrations (run `pnpm build` first) |
| `pnpm seed:ravenford` | Seed the Ravenford kernel and knowledge fixtures through the World Engine, and import the curated Ravenford pictures as DM-approved assets (ADR 0035); rerunning reports duplicates only. Run it with the server stopped |
| `pnpm dev:server` / `pnpm --filter @ltw/server start` | Run the server from source (watch) / from `dist` |
| `pnpm validate` | All checks in CI order, against a running database |
| `pnpm validate:ci-local` | CI-equivalent run: frozen install, start database, clean build, every check (`scripts/ci-local.sh`) |
| `deploy/scripts/build.sh` / `deploy/scripts/deploy.sh` | Build the server and proxy images from a committed revision / run them behind Caddy with TLS, backups and health checks (`deploy/RUNBOOK.md`, Russian and English; ADR 0037) |
| `deploy/verify/ci.sh` | The deployment check of CI: images of HEAD, a local stack with internal TLS, smoke checks, backup and restore drill, live stream (needs Docker and free ports 80/443) |

In unlimited image mode, setting the historical image ceiling to zero does not
stop dispatch. To restore a finite stop, record `--scope images --mode finite`
with the operator's authorization and set the image ceiling to zero. Cancellation,
provider failures and actual/unknown cost accounting remain active in both modes.

The campaign workshop opens generated drafts in Scenario and World preview. The
owner can inspect initial scenes, switch to one prepared character's permitted
view, inspect a static prepared encounter layout and explicitly request/select
draft pictures. Pictures require the existing `openrouter-openai` configuration
and stored images UNLIMITED policy; placeholder mode reports unavailable. A
candidate becomes visible in preview only after selection. Figures/maps require
the chosen portrait/location reference. Changed appearance/style/reference marks
affected choices stale while retaining bytes for comparison. Preview and image
selection create no live campaign. Activation remains a separate confirmed flow.
Recovery compatibility for workshop accounting/manifests is described in
`deploy/RUNBOOK.md`§3; installing this source does not migrate or enable a runtime.

CI (`.github/workflows/ci.yml`) runs the same steps on Node 24 as parallel jobs: static checks, unit tests, the build with migrations, seed and integration tests (PostgreSQL 18 service container), the UI and API journeys in three shards, and the deployment check (`deploy/verify/ci.sh`). The `CI passed` job fails unless every other job succeeded, so it is the one check to require.

## Knowledge API (development)

After `pnpm db:up`, `pnpm build`, `pnpm db:migrate`, and `pnpm seed:ravenford`, start the server (`pnpm dev:server`) and query:

```bash
curl -H "Authorization: Bearer dev-player-elowen" "http://127.0.0.1:3000/campaigns/ravenford/knowledge?perspective=PARTY"
```

Routes under `/campaigns/:campaignId/`:

- `GET knowledge` (filters `type`, `about`, `asOf`)
- `GET knowledge/:knowledgeId`
- `GET knowledge/:knowledgeId/related?depth=1..3`
- `GET entities`
- `GET entities/:entityId/knowledge`
- `GET memories` (filters `q`, `entity`, `location`, `from`, `to`, `kind`, `session`, `asOf`, `limit`)
- `GET memories/:memoryId`
- `GET sessions` (campaign members; no perspective)
- `GET session` (caller identity and permitted views; no perspective)
- `GET entities/:entityId/sheet` (DM or the perspective’s own character; ADR 0026)
- `GET entities/:entityId/context` (acting character only; ADR 0012)
- `GET encounter` (the running encounter as the perspective sees it; ADR 0015)
- `POST commands`
- `POST ai/intents` with `{ "text": … }` (DM only; returns a proposal, never committed; ADR 0017)
- `GET ai/traces/:traceId` (DM only)
- `POST authoring/proposals` with `{ traceId }` or `{ summary, commands }`; `GET authoring/proposals/:proposalId`; `POST …/revisions`, `…/commit`, `…/undo` (DM only; ADR 0018)

With `AUTH_MODE=invitations` (production, ADR 0036) there are no persona tokens: `POST /auth/redeem` turns a DM invitation link's token into an `ltw_session` cookie, `GET /auth/session` and `POST /auth/sign-out` follow, and the DM manages `GET|POST invitations`, `POST invitations/:invitationId/revoke` and `POST members/:characterId/revoke`. Every non-GET request needs the `Origin` of `PUBLIC_ORIGIN`.

Every knowledge GET requires `perspective=DM|PUBLIC|PARTY|PLAYER|CHARACTER:<id>|NPC:<id>`. Persona tokens are in `fixtures/ravenford/personas.json` (development and test only; production refuses them). Who sees what: ADR 0008 (knowledge) and ADR 0010 (memories); HTTP behavior: ADR 0009.

## Repository layout

```text
apps/server/         composition root: config, logging, migrations, HTTP (only package with I/O)
apps/web/            React/Vite Player/DM client (ADR 0026)
packages/contracts/  shared serializable contracts: kernel commands, results, IDs, world time
packages/domain/     World Kernel, knowledge, memory, character sheets (pure)
packages/rules/      deterministic SRD 5.2.1 slice rules (pure)
packages/context/    Context Engine: entity context, actions, legality, relevance (pure)
packages/combat/     Combat Engine: encounters, turns, attacks, spells, damage (pure)
packages/ai/         AI gateway: providers, routing, scoped context, proposals, traces (pure; no World Engine)
packages/ui/         shared character, knowledge, encounter, and status components
fixtures/ravenford/  Ravenford test fixtures and seeds (see its AGENTS.md)
tests/               repository-level architecture tests and browser journeys
scripts/             tooling (context budget, local CI)
deploy/              production deployment: images, Compose behind Caddy, backups, restore drill, runbook (ADR 0037)
docs/adr/            architecture decision records
reports/             stage completion reports
work-orders/         stage work orders (one authorized at a time)
```

Dependency direction is declared in `workspace-boundaries.json` and enforced by ESLint and `tests/architecture/` (see `docs/adr/0004-module-boundaries.md`).

## License notice

Rules mechanics come from the SRD 5.2.1 under CC-BY-4.0; see [`NOTICE.md`](NOTICE.md).

## Decisions

See [`docs/adr/README.md`](docs/adr/README.md). Pending product decisions are tracked in [`docs/IMPLEMENTATION_PREREQUISITES.md`](docs/IMPLEMENTATION_PREREQUISITES.md).
