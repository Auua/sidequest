import { describe, expect, it } from 'vitest'
import { stepTarget } from '../../src/game/grid'

describe('stepTarget', () => {
  it('returns the same pos when the target is blocked', () => {
    expect(stepTarget({ x: 2, y: 2 }, 'right', (x, y) => x === 3 && y === 2)).toEqual({ x: 2, y: 2 })
  })
  it('returns the neighbour when free', () => {
    const free = () => false
    expect(stepTarget({ x: 2, y: 2 }, 'up', free)).toEqual({ x: 2, y: 1 })
    expect(stepTarget({ x: 2, y: 2 }, 'down', free)).toEqual({ x: 2, y: 3 })
    expect(stepTarget({ x: 2, y: 2 }, 'left', free)).toEqual({ x: 1, y: 2 })
    expect(stepTarget({ x: 2, y: 2 }, 'right', free)).toEqual({ x: 3, y: 2 })
  })
})
