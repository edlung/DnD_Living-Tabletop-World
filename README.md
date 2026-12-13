# Living Tabletop World — the offline table

Play a campaign at one table in one room, with no internet, server or account: the DM's book (the
whole campaign as a book in its own style), the TV (a second screen of the DM's device showing what
the DM sends), dice for the DM alone or for everyone on the TV, and a player's card with dice on the
player's phone. 54 campaigns ship as book packs (`.ltwbook`); "The Lighthouse Between the Winds" is
the starter book inside the app.

The online product (server, accounts, live sessions, the workshop and AI, the deployment) was
removed in offline Stage 1270 (2026-11-29, ADR `docs/adr/0076-offline-table.md`); it is in git
history up to `194ca2ae`.

Agents: start with [`docs/AI_CONTEXT_MAP.md`](docs/AI_CONTEXT_MAP.md) and the nearest `AGENTS.md`.

## Prerequisites

- Node.js 24 or newer (`.node-version` pins 24 for CI)
- pnpm 11 (`packageManager` in `package.json`; `corepack enable`)

## Getting started

```bash
pnpm install --frozen-lockfile
pnpm run dev:table        # the starter book's pack, then the client on Vite's dev server
```

Other commands:

| Command | What it does |
|---|---|
| `pnpm run table:packs` | builds every library book's pack into `apps/table/packs-out/` (`-- --books a,b` for some) |
| `pnpm run table:site` | full web library, the [three-hero Lighthouse edition](docs/design/offline-table/README.md), ZIPs and illustrated DM references |
| `pnpm run test:editions` | verifies the downloads and illustrated references and plays the portable game in Chromium and WebKit |
| `pnpm run table:build` | the static client in `apps/table/dist/` (any static host; works offline after the first open) |
| `pnpm run test` | unit tests |
| `pnpm run test:table` | browser journeys in Chromium and WebKit on an iPad (build the packs and the client first) |
| `pnpm run test:table:live-library` | checks the full published library offline in Chromium and iPad WebKit |
| `pnpm run validate` | format, lint, types, context budget, unit tests, build, journeys |
| `pnpm run validate:ci-local` | the CI workflow's steps in sequence |
| `pnpm run campaigns:text` | the campaign text audit (`scripts/campaign-text/`) |

## Check the published books offline

With the workspace dependencies installed, run:

```bash
pnpm exec playwright install chromium webkit
pnpm run test:table:live-library
```

The default target is `https://ltw.vardahei.tech`. Set `LTW_TABLE_BASE_URL` to test another
deployment of the full library. The command reads its published packs directly. Each of the
54 books gets a fresh browser context on each profile. For an on-demand book, the test returns
to the shelf and reloads it while the last files are still saving. It also checks the book
installed on first open. With networking disabled, it reloads the shelf, reopens and reloads the
DM's book, then decodes every image in its pack. SHA-256 checks compare the offline bytes with
the published originals fetched by a separate client.

Open the per-book results with `pnpm exec playwright show-report playwright-report/live-library`.
To rerun one case, for example, use `pnpm run test:table:live-library --project=ipad --grep rain-check`.

## Layout

- `apps/table` — the client (TypeScript and Vite, no framework); `apps/ios`, `apps/android` — the
  native shells LTW DM and LTW Player; `apps/native-shim` — what both shells inject.
- `packages/dice`, `packages/sound` — the 3D dice and their sound.
- `scripts/table-packs` — turns the repository's books into packs.
- `campaigns/`, `fixtures/campaign-library/` — the books' data and pictures.
- `docs/`, `work-orders/`, `reports/`, `reviews/` — plans, scopes, reports, the owner's words.
