import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20000,
    // tests that build all content (popup-scan, news) need more than node's default heap once the game has ~80 days
    execArgv: ['--max-old-space-size=8192'],
  },
})
