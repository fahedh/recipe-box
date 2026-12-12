import { defineConfig, devices } from '@playwright/test';

// The home page count checks start their own dev server from this task's files on port 5183,
// never reusing one that is already running (port 5173 may be serving a different version).
const port = 5183;
const address = `http://localhost:${port}/`;

export default defineConfig({
  testDir: './e2e',
  testMatch: 'home-count.spec.ts',
  use: {
    baseURL: address,
    ...devices['Pixel 7'],
  },
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort`,
    url: address,
    reuseExistingServer: false,
  },
});
