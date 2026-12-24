#!/usr/bin/env bash
# CI-equivalent local validation: every step of .github/workflows/ci.yml, in sequence. Hosted CI
# runs them as parallel jobs, each on a fresh checkout:
#   Static checks    Format check, Lint, Typecheck, Context budget
#   Unit tests       Unit tests
#   Table client     Clean build, book packs, the table's build, its journeys (Chromium, iPad WebKit;
#                    hosted CI splits them into six jobs)
#   CI passed        fails unless every job above succeeded; nothing to run here
# Since offline Stage 1270 there is no server, database or deployment to check.
set -euo pipefail
cd "$(dirname "$0")/.."

export NODE_ENV=test

step() { printf '\n==> %s\n' "$1"; }

step 'Install (frozen lockfile)';  pnpm install --frozen-lockfile
step 'Format check';               pnpm run format:check
step 'Lint';                       pnpm run lint
step 'Typecheck';                  pnpm run typecheck
step 'Context budget';             pnpm run context-budget
step 'Unit tests';                 pnpm run test
step 'Clean build';                pnpm run clean && pnpm run build
step 'Book packs';                 node scripts/table-packs/build.ts --books lighthouse,marrow-crown,broken-wheel,ravenford
step 'Build the table client';     pnpm run table:build
step 'Floor under the client';     pnpm run table:floor
step 'Browsers for table journeys'; pnpm exec playwright install chromium webkit
step 'Table journeys';             pnpm run test:table

printf '\nCI-equivalent validation passed.\n'
