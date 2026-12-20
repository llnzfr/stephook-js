import { defineConfig } from '@playwright/test';

const browser = (process.env.STEPHOOK_BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit';

export default defineConfig({
  testDir: 'tests',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5301' },
  projects: [{ name: browser, use: { browserName: browser } }],
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:5301',
    reuseExistingServer: !process.env.CI,
  },
});
