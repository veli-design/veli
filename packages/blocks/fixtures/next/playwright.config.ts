import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  workers: 1,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    {
      name: 'firefox',
      testMatch: [
        '**/filter-bar-hydration.spec.ts',
        '**/filter-bar-breakpoint.spec.ts',
        '**/token-architecture.spec.ts',
        '**/service-detail-parity.spec.ts',
        '**/service-detail-summaries.spec.ts',
        '**/service-detail-guideline-tables.spec.ts',
      ],
      use: { browserName: 'firefox' },
    },
    {
      name: 'webkit',
      testMatch: [
        '**/filter-bar-hydration.spec.ts',
        '**/filter-bar-breakpoint.spec.ts',
        '**/footer-slots.spec.ts',
        '**/sign-in.spec.ts',
        '**/token-architecture.spec.ts',
        '**/service-detail-parity.spec.ts',
        '**/service-detail-summaries.spec.ts',
        '**/service-detail-guideline-tables.spec.ts',
      ],
      use: { browserName: 'webkit' },
    },
  ],
  use: { baseURL: 'http://127.0.0.1:3219', browserName: 'chromium' },
  webServer: {
    command: 'corepack pnpm start --port 3219',
    url: 'http://127.0.0.1:3219',
    reuseExistingServer: false,
  },
});
