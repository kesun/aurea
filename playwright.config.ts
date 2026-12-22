import { defineConfig } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const baseURL = 'http://127.0.0.1:14782'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  updateSnapshots: 'none',
  timeout: 60000,
  webServer: {
    command: 'node serve.cjs',
    url: baseURL + '/library',
    reuseExistingServer: false,
    env: { AUREA_TEST_DIR: mkdtempSync(join(tmpdir(), 'aurea-e2e-')) },
  },
  use: { baseURL, channel: 'chrome', reducedMotion: 'reduce' },
  expect: { toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.003 } },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 430, height: 932 }, isMobile: true, hasTouch: true } },
  ],
})
