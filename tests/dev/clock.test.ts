import { describe, expect, it } from 'vitest'
import { devClock } from '../../src/dev/clock'

const localDate = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

describe('devClock', () => {
  it('uses the fixed date and the dev save in dev', () => {
    const c = devClock('?now=2026-12-05', true)
    expect(localDate(c.now())).toBe('2026-12-05')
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
