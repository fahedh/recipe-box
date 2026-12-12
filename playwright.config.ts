import { defineConfig, devices } from '@playwright/test';

// Browser checks run against the local dev server only, on a phone-sized screen.
export default defineConfig({
  testDir: './e2e',
  // These checks use their own configurations and dedicated servers.
  testIgnore: ['home-count.spec.ts', 'kitchen-routine.spec.ts'],
  use: {
    baseURL: 'http://localhost:5173/',
    ...devices['Pixel 7'],
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173/',
    reuseExistingServer: true,
  },
});
