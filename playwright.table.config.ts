import { defineConfig, devices } from '@playwright/test';

/**
 * Journeys of the local client `apps/table` (offline Stages 1210-1260): the built app served as
 * static files, no server behind it. Run `pnpm run table:packs && pnpm run table:build` first (CI's
 * "Table" job does), then `pnpm run test:table`. Chromium on a laptop and WebKit on an iPad, the
 * DM's main device (the owner's answer of 2026-11-29). Set LTW_TABLE_BASE_URL to run the same
 * journeys against a deployed table and its relay.
 */
const liveURL = process.env['LTW_TABLE_BASE_URL'];

export default defineConfig({
  testDir: './tests/table',
  outputDir: './test-results/table',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: 0,
  workers: liveURL ? 1 : 2,
  timeout: liveURL || process.env['CI'] ? 120_000 : 60_000,
  // A hosted runner has no video card: the table on the TV is drawn by the processor there.
  expect: { timeout: liveURL || process.env['CI'] ? 25_000 : 8_000 },
  reporter: 'list',
  use: {
    baseURL: liveURL || 'http://127.0.0.1:4620',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'ipad',
      use: { ...devices['iPad Pro 11 landscape'] },
      // WebKit on a hosted runner plays the journeys four to five times slower than a laptop, and
      // the long book journeys (Lighthouse's story, PR 242) need more than two minutes there.
      ...(process.env['CI'] && !liveURL ? { timeout: 360_000 } : {}),
    },
  ],
  webServer: liveURL
    ? []
    : [
        {
          command:
            'node_modules/.bin/vite preview --config apps/table/vite.config.ts --host 127.0.0.1 --port 4620 --strictPort',
          url: 'http://127.0.0.1:4620/',
          reuseExistingServer: !process.env['CI'],
          timeout: 60_000,
        },
        {
          // Players' rolls on the TV (ADR 0077): the relay the preview proxies `/relay` to, without
          // the minute limit of one home address.
          command: 'node tests/table/relay-server.ts',
          url: 'http://127.0.0.1:4621/relay/healthz',
          reuseExistingServer: !process.env['CI'],
          timeout: 30_000,
        },
        {
          // A hero painted and written for one player (ADR 0126): the studio with stand-ins for its providers.
          command: 'node tests/table/studio-server.ts',
          url: 'http://127.0.0.1:4622/studio/healthz',
          reuseExistingServer: !process.env['CI'],
          timeout: 30_000,
        },
      ],
});
