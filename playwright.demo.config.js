import { defineConfig, devices } from '@playwright/test';

// E2E against the demo instance (PLN-TSK-0368): `npm run test:e2e:demo`. The test user
// signs in with a custom token minted from the instance's service account.
const PORT = 4330;

export default defineConfig({
  testDir: './playwright/demo',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/demo' }]],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  webServer: {
    // Reads the instance's env file directly: the active instance of the workspace is left untouched.
    command: `dotenv -e planning-game-instances/${process.env.E2E_INSTANCE ?? 'demo'}/.env.dev -- astro dev --mode dev --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 180_000
  },
  globalSetup: './playwright/demo/global-setup.js',
  globalTeardown: './playwright/demo/global-teardown.js'
});
