import { defineConfig } from '@playwright/test'

// Teste la version de production déjà construite, sur un petit téléphone.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  expect: { timeout: 4_000 },
  maxFailures: 4,
  use: { actionTimeout: 6_000, baseURL: 'http://localhost:4173', viewport: { width: 360, height: 740 }, hasTouch: true, locale: 'fr-FR' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort --bypass-lock', port: 4173, timeout: 20_000 },
})
