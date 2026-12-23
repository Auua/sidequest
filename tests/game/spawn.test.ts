import { describe, expect, it } from 'vitest'
import { spawnTile } from '../../src/game/spawn'

describe('spawnTile', () => {
  it('uses the door tile when free', () => {
    expect(spawnTile({ x: 5, y: 5 }, () => false)).toEqual({ x: 5, y: 5 })
  })
  it('falls back to the tile below, then the others', () => {
    expect(spawnTile({ x: 5, y: 5 }, (x, y) => x === 5 && y === 5)).toEqual({ x: 5, y: 6 })
    expect(spawnTile({ x: 5, y: 5 }, (x, y) => x === 5 && y >= 5)).toEqual({ x: 5, y: 4 })
  })
  it('the real town station door has a free tile', async () => {
    const map = (await import('../../public/maps/town.json')).default as { layers: { name: string; data?: number[]; objects?: { name: string; x: number; y: number }[] }[] }
    const b = map.layers.find((l) => l.name === 'buildings')!.data!
    const st = map.layers.find((l) => l.name === 'triggers')!.objects!.find((o) => o.name === 'station')!
    const t = spawnTile({ x: Math.floor(st.x / 16), y: Math.floor(st.y / 16) }, (x, y) => b[y * 30 + x] !== 0)
    expect(b[t.y * 30 + t.x]).toBe(0)
  })
})
