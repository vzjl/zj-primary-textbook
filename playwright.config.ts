import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  timeout: 90000,
  webServer: {
    command: 'npm run build && node server.mjs', url: 'http://127.0.0.1:4173',
    env: { SHIJIE_LOOPBACK: '1' }, reuseExistingServer: process.env.SHIJIE_LOOPBACK==='1',
  },
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'msedge',
    actionTimeout: 5000,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  },
})
