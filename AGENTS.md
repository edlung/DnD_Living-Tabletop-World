> Current owner policy (2026-10-15): one session, one model. `docs/PROJECT_WORKFLOW.md` controls new work.
> The model selected in the session plans, implements, verifies and reports; no orchestrator, no
> separate writer/reviewer roles, no model or effort pinning. Older assignments are historical.

# Model Selection Notice

The model selected in the session does the work. `EFFORT_MATRIX.md` and work-order model/effort banners are historical suggestions, not requirements. At a checkpoint, obey the HARD STOP.

# Living Tabletop World Agent Instructions

Current owner instruction (2026-12-21) for game releases: deploy each new playable version to the
existing VPS and verify the public game before reporting delivery. Only create ZIPs on explicit
request. See the active section of `docs/PROJECT_WORKFLOW.md` for the Lighthouse site and checks.
Keep deployment separate from tests and local builds.

Owner request 2026-11-29 (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`): the project's goal changed
to offline play only — the DM's book, the TV as the DM's second screen, dice for the DM and for the
table, the player's card with dice (`docs/OFFLINE_TABLE_PLAN.md`, ADR 0076 accepted). Stages
1200–1260 done and merged; then (record `removal`): Stage 1270 removes the online product and the
studio's scripts ("Remove everything"), Stage 1280 makes the native apps offline shells, and the
table client becomes a responsive web version for every screen; each its own pull request.
Deployment, hosting and switching off the VPS stay the owner's. **Since Stage 1270 the product is
`apps/table` alone**: no server, database, AI or deployment. Many older entries below and in
`docs/` name code that is now only in git history (up to `194ca2ae`).

Owner request 2026-11-23 (`reviews/OWNER_BOOK_INTERFACE_2026-11-23.json`): the whole interface as
a book (`docs/BOOK_INTERFACE_PLAN.md`, ADR 0075, acceptance map `docs/BOOK_INTERFACE_MAP.md`);
the demo accepted («Принимаю, дальше»), Stages 1000–1140 authorized, each in its own pull request
stacked on the one before; replaced at once, the workshop fully as a manuscript; every book in its
own campaign's style, book pictures by Codex CLI; merges and deployment stay the owner's.

Owner request 2026-11-22 (`reviews/OWNER_DM_BOOK_2026-11-22.json`): the DM's book — a campaign's
story as a book on the DM's screen, for all 55 campaigns (Stages 900–930, `docs/DM_BOOK_PLAN.md`,
ADR 0074), each stage in its own pull request, without stops between them, a report at the end of
930; Stages 940 and 950 are not authorized; merges and deployment stay the owner's.

Owner request 2026-11-16 (`reviews/OWNER_TABLE_IDEAS_2026-11-16.json`): ten ideas borrowed from
other D&D tools (Stages 800–890, `docs/TABLE_IDEAS_PLAN.md`, ADR 0073), each stage in its own pull
request; technical checkpoints pass with the usual checks and reports; merges and deployment stay
the owner's.

Owner request 2026-11-02 (`reviews/OWNER_NATIVE_APPS_2026-11-02.json`): native apps — LTW Player
(iOS, iPadOS, Android) and LTW DM (iOS, iPadOS) as shells around the server's client (Stage 700,
`docs/NATIVE_APPS_PLAN.md`, ADR 0070). Native code lives in `apps/ios` and `apps/android`; each has
its own `AGENTS.md`.

Owner request 2026-11-01 (`reviews/OWNER_PRODUCT_COMPLETION_2026-11-01.json`): finish the product
(Stages 500–540, `docs/PRODUCT_COMPLETION_PLAN.md`) with minimal interruptions; the owner delegated the
program's product decisions (recorded in the plan). Technical checkpoints pass autonomously with the usual
checks and reports; World Engine authority, knowledge isolation and the deployment/credential limits stay.

Owner override for the AI campaign program, 2026-10-30:
`reviews/OWNER_CAMPAIGN_CONTINUATION_2026-10-30.json` accepts Stage 380 and authorizes
the session to pass the technical checkpoints of Stages 390–450 autonomously.
Keep scoped work orders, verification, adversarial passes and reports; continue
between these stages without intermediate owner confirmation. Show the finished
functionality at the end. This overrides the technical HARD STOP below for this
program only; product authority, runtime DM confirmation, human acceptance honesty,
deployment/credential/publication restrictions and all architecture invariants remain.

Start with `docs/AI_CONTEXT_MAP.md`, then read the nearest applicable `AGENTS.md` and the files needed for the task.
Use `AGENT_WORKFLOW.md` for protocol and `docs/PROJECT_WORKFLOW.md` for current status.
Use `ARCHITECTURE_INVARIANTS.md` whenever work touches authority, state, knowledge, rules, history, AI mutation, or UX guarantees.
Use the current file under `work-orders/` as the only authorized implementation scope.
Do not begin a later stage unless explicitly authorized.
At formal checkpoints, run all checks and your own adversarial pass, create the required Markdown handoff and STOP for the owner's disposition.

# Context and Module Boundaries

- Organize code by cohesive feature/domain boundaries; keep orchestration thin and use direct imports.
- Aim for at most 500 lines per active source, test, E2E, or stylesheet file; 700 lines is the hard ceiling. Extract a cohesive boundary before extending an oversized file.
- Maintain `docs/AI_CONTEXT_MAP.md` as entry points change. Add nested `AGENTS.md` for complex domains, generated data, fixtures, migrations, and historical reports when those areas are created.
- Query large files and datasets narrowly. Keep generated assets, logs, and historical artifacts outside normal source context.
- Stage 0 must provide an automated context-budget check in local validation and CI.
