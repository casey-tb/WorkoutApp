import { defineConfig, devices } from '@playwright/test'
import { BASE_PATH } from './src/config.ts'

const url = `http://localhost:4173${BASE_PATH}`

export default defineConfig({
  testDir: 'tests/screens',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { ...devices['iPhone 15'], browserName: 'chromium', baseURL: url },
  // Offline support only exists in the built app, so the tests run against that.
  webServer: { command: 'npm run build && npm run preview', url },
})
