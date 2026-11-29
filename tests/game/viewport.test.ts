import { describe, expect, it } from 'vitest'
import { coverZoom } from '../../src/game/viewport'

describe('coverZoom (integer zoom so the 480x320 town covers the window)', () => {
  it('1920x958: 4x (1920 wide fills; height scrolls with the player)', () => {
    expect(coverZoom(1920, 958, 480, 320)).toBe(4)
  })
  it('1440x960 is exactly 3x', () => {
    expect(coverZoom(1440, 960, 480, 320)).toBe(3)
  })
  it('rounds up so no empty strip remains', () => {
    expect(coverZoom(1441, 900, 480, 320)).toBe(4)
    expect(coverZoom(1280, 720, 480, 320)).toBe(3)
  })
  it('tall phone: height decides', () => {
    expect(coverZoom(390, 844, 480, 320)).toBe(3)
  })
  it('never below 1, and safe for a zero-size parent', () => {
    expect(coverZoom(200, 100, 480, 320)).toBe(1)
    expect(coverZoom(0, 0, 480, 320)).toBe(1)
  })
  it('ignores float noise at exact multiples', () => {
    expect(coverZoom(960.0000001, 640, 480, 320)).toBe(2)
  })
})
