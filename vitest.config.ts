import { defineConfig } from 'vitest/config';

/**
 * One project since offline Stage 1270 (`pnpm test`): fast, deterministic, no external services;
 * the integration project left with the server and its database.
 * Workspace packages resolve to their TypeScript sources via the
 * `@ltw/source` export condition, so tests never depend on a prior build.
 */
// `.claude/worktrees/` holds other checkouts of this repository (Claude Code sessions).
const exclude = ['**/node_modules/**', '**/dist/**', '**/.claude/**'];
export default defineConfig({
  ssr: { resolve: { conditions: ['@ltw/source', 'node', 'development|production'] } },
  test: {
    // Both projects: the global `fetch` is a trap (no test reaches the network; ADR 0032, C).
    setupFiles: ['./tests/setup/no-network.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['**/*.test.ts'],
          exclude,
          environment: 'node',
        },
      },
    ],
  },
});
