import { defineConfig, devices } from '@playwright/test';

// Keep this check separate from the app on 5173 and the home-count check on 5183.
// A busy port must fail instead of checking another copy or changing ports.
const port = 5186;
const address = `http://localhost:${port}/`;

export default defineConfig({
  testDir: './e2e',
  testMatch: 'kitchen-routine.spec.ts',
  timeout: 60_000,
  use: {
    baseURL: address,
    ...devices['Pixel 7'],
    storageState: { cookies: [], origins: [] },
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: address,
    reuseExistingServer: false,
  },
});
