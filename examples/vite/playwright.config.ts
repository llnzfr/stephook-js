import { defineConfig } from '@playwright/test';

const browser = (process.env.STEPHOOK_BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit';

export default defineConfig({
  testDir: 'tests',
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:5302' },
  projects: [{ name: browser, use: { browserName: browser } }],
  webServer: {
    command:
      'vite build --mode test --outDir dist/test && vite preview --outDir dist/test --host 127.0.0.1 --port 5302 --strictPort',
    url: 'http://127.0.0.1:5302',
    reuseExistingServer: !process.env.CI,
  },
});
