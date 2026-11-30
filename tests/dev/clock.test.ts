import { describe, expect, it } from 'vitest'
import { devClock } from '../../src/dev/clock'

describe('devClock', () => {
  it('uses the fixed date and the dev save in dev', () => {
    const c = devClock('?now=2026-12-05', true)
    expect(c.now().toISOString().slice(0, 10)).toBe('2026-12-05')
    expect(c.saveKey).toBe('sidequest-save-dev')
  })
  it.each([['?now=abc', true], ['?now=2026-12-05', false], ['', true], ['?now=2026-02-31', true]])(
    'falls back to the real clock and save for %s (dev=%s)',
    (q, dev) => {
      const c = devClock(q, dev)
      expect(c.fixed).toBeNull()
      expect(c.saveKey).toBe('sidequest-save')
      expect(Math.abs(c.now().getTime() - Date.now())).toBeLessThan(1000)
    },
  )
})
