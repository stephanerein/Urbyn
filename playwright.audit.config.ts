import { defineConfig } from '@playwright/test';

/**
 * Configuration Playwright réservée aux audits UX/UI d'Urbyn.
 *
 * - Ne démarre aucun serveur : lancer le site avant (`npm run dev`) ou viser un
 *   autre environnement avec URBYN_URL, par exemple
 *   URBYN_URL=https://staging.example.com npm run audit:ux
 * - Trois profils d'écran : desktop, tablette, mobile.
 * - Toutes les sorties (captures, rapport HTML, JSON, traces) vont dans
 *   audit-ux/sorties/, dossier ignoré par Git.
 */
export default defineConfig({
  testDir: './audit-ux',
  testMatch: '**/*.spec.ts',
  outputDir: './audit-ux/sorties/resultats',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: './audit-ux/sorties/rapport', open: 'never' }],
    ['json', { outputFile: './audit-ux/sorties/resultats.json' }],
  ],
  use: {
    baseURL: process.env.URBYN_URL ?? 'http://localhost:5180',
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    screenshot: 'on',
    trace: 'retain-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'tablette',
      use: {
        browserName: 'chromium',
        viewport: { width: 820, height: 1180 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'mobile',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
