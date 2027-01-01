import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: 60_000,
  // The Chrome that is installed. Without this line: npx playwright install chromium
  use: { channel: 'chrome' },
  webServer: { command: 'npm run dev', url: 'http://localhost:5187', reuseExistingServer: !process.env.CI },
});
