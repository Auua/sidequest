import { defineConfig } from 'vitest/config'

// Files that compile the whole game (tests/helpers/build.ts). One build takes about half a minute and a few GB, so
// running one per file in parallel times out; these share one worker and one build instead.
const FULL_BUILD = [
  'tests/content/week*-news.test.ts',
  'tests/content/day1-cards.test.ts',
  'tests/content/popup-scan.test.ts',
]

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 20000,
    // tests that build all content (popup-scan, news) need more than node's default heap once the game has ~80 days
    execArgv: ['--max-old-space-size=8192'],
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/**/*.test.ts'], exclude: FULL_BUILD, sequence: { groupOrder: 0 } },
      },
      {
        extends: true,
        test: { name: 'full-build', include: FULL_BUILD, isolate: false, maxWorkers: 1, sequence: { groupOrder: 1 } },
      },
    ],
  },
})
