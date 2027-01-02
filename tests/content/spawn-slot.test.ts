import { describe, expect, it } from 'vitest'
import { DaySchema } from '../../src/content/schema'

const slot = (extra: object) => ({ day: 1, title: 'x', slots: [{ quest: 'q', location: 'home', time: '夕方', ...extra }, { review: true, location: 'home', time: '夜' }] })

describe('slot spawn', () => {
  it('accepts spawn: station', () => {
    expect(DaySchema.safeParse(slot({ spawn: 'station' })).success).toBe(true)
  })
  it('rejects other spawn values', () => {
    expect(DaySchema.safeParse(slot({ spawn: 'home' })).success).toBe(false)
  })
})
