import { defineConfig } from '@playwright/test';

const browser = (process.env.STEPHOOK_BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit';

export default defineConfig({
  testDir: 'tests',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5303' },
  projects: [{ name: browser, use: { browserName: browser } }],
  webServer: {
    // The test build is also a production build: the SDK is put on `window` for the helper only.
    command: 'next build && next start --hostname 127.0.0.1 --port 5303',
    env: { NEXT_PUBLIC_STEPHOOK_TEST: 'true', NEXT_TELEMETRY_DISABLED: '1' },
    url: 'http://127.0.0.1:5303',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
