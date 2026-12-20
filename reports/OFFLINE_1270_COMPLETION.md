# Offline Stage 1270 — removing the online product: completion report

Work order `work-orders/OFFLINE_1270.md`; the owner's word and answer
`reviews/OWNER_OFFLINE_TABLE_2026-11-29.json` (`removal`); ADR 0076 (now accepted). Branch
`claude/offline-1270-remove-online` from main `194ca2ae` (PRs 115–121 merged in order).

## Кратко по-русски

Онлайн-продукта в репозитории больше нет: сервер, онлайн-клиент, базы и миграции, деплой, вход и
аккаунты, живые сессии, мастерская и ИИ, их тесты, проверки CI и скрипты студии удалены. Остались
приложение стола `apps/table`, кубики и звук, сборщик пакетов книг, данные и картинки всех 53 книг,
нативные оболочки (их переделывает этап 1280). Материалы книг, которые лежали в онлайн-клиенте,
перенесены в `campaigns/interface/`, и все 53 книги собираются в пакеты как раньше. VPS работает,
пока вы его не выключите.

## What changed

- **Moved** (git renames, 1,006 files) into `campaigns/interface/`: `book-materials/` (56 books'
  bindings, papers, tabs and icons), `table-materials/` (55 ornaments), `themes.json` (accents and
  lettering), `kit/` (the GPT catalogue art: items, spells, weapons, kinds, monsters, 5.6 MB — all
  of it, so a future book finds its art). `scripts/table-packs/book.ts` reads them there; the 53
  offline DM reference pages point at the moved pictures (0 broken links).
- **Removed** (3,289 files): `apps/server`, `apps/web`, the packages `ai`, `combat`, `context`,
  `contracts`, `domain`, `rules`, `ui`; `deploy/`, `docker-compose.yml`, `.env.example`; the online
  Playwright configs and suites; the server's architecture tests; every studio script but
  `table-packs`, `context-budget` and `campaign-text`; the old demo `docs/design/offline-table/`
  (it read the online client's files; `apps/table` is its successor). The lockfile lost 678 lines.
- **Rewritten**: root scripts (`build` = packages and the table; `validate`; `dev:table`;
  `campaigns:text`), `tsconfig*.json`, `vitest.config.ts` (one project), `eslint.config.js`,
  `scripts/lint-parts.ts`, `workspace-boundaries.json` (three packages) and its tests, CI (Static
  checks, Unit tests, Table client, CI passed), `scripts/ci-local.sh`, `ARCHITECTURE_INVARIANTS.md`
  v1.0 (eight invariants of the offline table, from ADR 0076 §3), ADR 0076 (accepted; §2.2 amended
  for the studio), `README.md`, `AGENTS.md`, `tests/AGENTS.md`, `campaigns/interface/AGENTS.md`,
  the packages' and the client's `AGENTS.md`, `docs/AI_CONTEXT_MAP.md` (now one page; the old one at
  `194ca2ae`), `docs/PROJECT_WORKFLOW.md`.

## Checks

| Check                                                          | Result                                                                                                          |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `pnpm run format:check`, `pnpm run lint`, `pnpm run typecheck` | Pass                                                                                                            |
| `pnpm run context-budget`                                      | Pass: 188 active files, none over the target                                                                    |
| `pnpm run test`                                                | Pass: 15 files, 161 tests (all 53 books walked dry, the pack format, fair dice, fights, hero codes, boundaries) |
| `pnpm run clean && pnpm run build`                             | Pass                                                                                                            |
| All 53 packs built from the moved materials                    | Pass: 53 files, 429 MB                                                                                          |
| `pnpm run test:table` (Chromium, iPad WebKit)                  | 27 pass, 1 skipped by design (the offline open, Chromium only)                                                  |

**Adversarial pass.** Every file the builder read under `apps/web` was listed by instrumenting a
dry build of all 53 books (704 paths) before the move; each now resolves under
`campaigns/interface/`. Nothing left in `apps/`, `packages/` or `scripts/` imports a removed
package (typecheck and lint over the whole repository). The boundaries now say every remaining
package is a browser package barred from network, storage and AI drivers. Historical documents
still name removed code; the context map and `AGENTS.md` say so and point at `194ca2ae`.

**Not done here.** The native shells still open a server origin (Stage 1280). The built-ins
Ravenford and Hollowmere are not packed (their books wait for the owner's reading). The VPS, its
data and its accounts are untouched.
