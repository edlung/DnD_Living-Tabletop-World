import { defineConfig } from '@playwright/test';

import table from './playwright.table.config.ts';

export default defineConfig({
  ...table,
  testDir: './tests/table-library',
  outputDir: './test-results/live-library',
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/live-library', open: 'never' }]],
  workers: 2,
  retries: 0,
  timeout: 240_000,
  expect: { timeout: 45_000 },
  use: {
    ...table.use,
    baseURL: process.env['LTW_TABLE_BASE_URL'] || 'https://ltw.vardahei.tech',
    serviceWorkers: 'allow',
  },
  webServer: [],
});
