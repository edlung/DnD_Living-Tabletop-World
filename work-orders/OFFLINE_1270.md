# Work Order — Offline Stage 1270: removing the online product

Authority: the owner's «Делай слияние. Удаляй онлайн части. Приступай к этапу 1280. И сделай
адаптивную веб-версию для всех экранов…» of 2026-11-29 and the owner's answer "Remove everything" to the
question about the studio's scripts (`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json`, `removal`).
Program `docs/OFFLINE_TABLE_PLAN.md` §6 and §10; ADR 0076 §2 (amended). Branch
`claude/offline-1270-remove-online` from main `194ca2ae` (PRs 115–121 merged).

## Deliver

1. **Move what the pack builder reads out of `apps/web`** into `campaigns/interface/`: every
   book's materials (`book-materials/`), ornaments (`table-materials/`), the themes
   (`themes.json`) and the UI kit's catalogue art (`kit/`); `scripts/table-packs/book.ts` reads
   them there, and every library book still builds (the dry walk of `books.test.ts`). The offline
   DM reference pages in `campaigns/interface/` point at the moved pictures.
2. **Remove the online product**: `apps/server`, `apps/web`, the packages only they used (`ai`,
   `combat`, `context`, `contracts`, `domain`, `rules`, `ui`), `deploy/`, `docker-compose.yml`,
   `.env.example`, the online Playwright configs and suites (`tests/e2e`, `deploy`, `evidence`,
   `i18n`, `ui-kit`, `campaign-readiness`), the architecture tests of the server, and the old demo
   `docs/design/offline-table/` (it read from `apps/web`; `apps/table` is its successor).
3. **Remove the studio's scripts** (the owner's answer): every `scripts/` folder except
   `table-packs`, `context-budget` and `campaign-text` (Python, reads only `campaigns/`); the
   books' data (`fixtures/`, `campaigns/`) stays.
4. **Rewrite for the local product**: root scripts (`build`, `validate`, `dev:table`), the
   lockfile, `tsconfig*.json`, `vitest.config.ts` (one project), `eslint.config.js`,
   `scripts/lint-parts.ts`, `workspace-boundaries.json` and its tests, CI (static, unit, the table
   client, `CI passed`), `scripts/ci-local.sh`, `ARCHITECTURE_INVARIANTS.md` (ADR 0076 §3),
   ADR 0076 (accepted), `README.md`, `AGENTS.md`, `tests/AGENTS.md`, `campaigns/interface/AGENTS.md`,
   the packages' and the client's `AGENTS.md`, `docs/AI_CONTEXT_MAP.md`, `docs/PROJECT_WORKFLOW.md`.

## Boundaries

The table client's behaviour does not change. The native shells still point at a server origin
until Stage 1280. Historical documents (`docs/`, `reports/`, `work-orders/`, `reviews/`, older
ADRs) stay as written. The VPS, its data and its accounts are the owner's to switch off; nothing is
deployed or published.
