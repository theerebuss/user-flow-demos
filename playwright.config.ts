import { defineConfig } from '@playwright/test';

// DEMO_SPECS: folder with the throwaway specs (required)
// DEMO_OUT: folder for the raw recordings (default ./results)
// DEMO_BASE_URL: the app URL (default http://localhost:3000)
// DEMO_SERVER_COMMAND: command that serves the app at DEMO_BASE_URL; omit when the app already runs
// DEMO_SERVER_DIR: folder to run DEMO_SERVER_COMMAND in
const specs = process.env.DEMO_SPECS;
if (!specs) throw new Error('Set DEMO_SPECS to the folder holding the demo specs');

const baseURL = process.env.DEMO_BASE_URL ?? 'http://localhost:3000';
const serverCommand = process.env.DEMO_SERVER_COMMAND;
const viewport = { width: 1280, height: 720 };

export default defineConfig({
  testDir: specs,
  testMatch: '**/*.spec.ts',
  outputDir: process.env.DEMO_OUT ?? './results',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  timeout: 300_000,
  // Short, so a failing "before" video does not idle for a minute
  expect: { timeout: Number(process.env.DEMO_EXPECT_TIMEOUT ?? 20_000) },
  use: {
    browserName: 'chromium',
    baseURL,
    viewport,
    launchOptions: { slowMo: Number(process.env.DEMO_SLOW_MO ?? 100) },
    navigationTimeout: 30_000,
    actionTimeout: 25_000,
    // The `user` fixture in demo.ts records the video once the first page is ready, and draws the cursor and click markers
    video: 'off',
  },
  webServer: serverCommand
    ? {
        command: serverCommand,
        cwd: process.env.DEMO_SERVER_DIR,
        // Waits for the port to open: a URL check fails on servers that only answer page requests
        port: Number(new URL(baseURL).port || (baseURL.startsWith('https') ? 443 : 80)),
        timeout: 120_000,
        reuseExistingServer: true,
      }
    : undefined,
});
