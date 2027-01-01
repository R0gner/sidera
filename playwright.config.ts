import { defineConfig } from '@playwright/test';

// A port and a folder for each run, so that several can test at once. The workers inherit it.
const port = process.env['SIDERA_PORT'] ??= String(20000 + Math.floor(Math.random() * 20000));

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // Machines that are busy with something else need longer
  expect: { timeout: 15_000 },
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  outputDir: `test-results/${port}`,
  // The Chrome that is installed. Drawn by the processor, the graphics chip is not even opened: a test must never take down the machine it runs on.
  use: {
    channel: process.env['BROWSER_CHANNEL'] ?? 'chrome', baseURL: `http://localhost:${port}`, trace: 'retain-on-failure', locale: 'en-US',
    launchOptions: { args: ['--render-node-override=/dev/null', '--disable-accelerated-video-decode', '--disable-accelerated-video-encode'] },
  },
  webServer: {
    // --bypass-lock: Vite allows one preview for each project, here every run has its own port and folder
    command: `npx vite build --mode test --logLevel warn --outDir dist-test/${port} && npx vite preview --port ${port} --strictPort --bypass-lock --outDir dist-test/${port}`,
    url: `http://localhost:${port}`,
  },
  globalTeardown: './tests/e2e/teardown.ts',
});
