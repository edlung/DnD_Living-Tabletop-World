# Repository-level Tests

Cross-cutting tests that do not belong to one package. Package behavior is tested next to its source (`src/**/*.test.ts`).

- `architecture/` — workspace boundary enforcement (`workspace-boundaries.json`, `docs/adr/0004-module-boundaries.md`): the table client and its two packages (`@ltw/dice`, `@ltw/sound`) import no network, storage or AI driver; test support never reaches production sources.
- `setup/no-network.ts` — the unit tests' setup file (`vitest.config.ts`): the global `fetch` is a trap, and a test that calls it fails. `architecture/no-network.test.ts` proves the trap is active by its registry symbol.
- `table/` — the table client's browser journeys (`pnpm run test:table`, `playwright.table.config.ts`): Chromium and WebKit on an iPad against the built client on port 4620. Build the packs and the client first (`node scripts/table-packs/build.ts --books lighthouse,marrow-crown,broken-wheel,ravenford`, `pnpm run table:build`). Only Lighthouse is then on the shelf; a journey through another book adds its pack from a file (`imported-book.ts`). The players' relay is the product's own without the minute limit of one home address (`relay-server.ts`).
- `table-library/` — the full published shelf in Chromium and iPad WebKit. Run `pnpm run test:table:live-library` for all 54 books. Each case uses a fresh browser context and checks every pack image offline. See the root README for the target URL and report.

The online product's suites (`e2e/`, `deploy/`, `evidence/`, `i18n/`, `ui-kit/`, `campaign-readiness/`) left with it in offline Stage 1270; they stay in git history.
