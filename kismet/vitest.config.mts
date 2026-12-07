import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Unit tests for pure logic. Database rules are covered by pgTAP (npm run test:db), flows by Playwright (npm run test:e2e). */
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'server-only': fileURLToPath(new URL('./test/server-only.ts', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
