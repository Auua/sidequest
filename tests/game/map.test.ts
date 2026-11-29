import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface Layer {
  name: string
  type: string
  width?: number
  height?: number
  data?: number[]
  objects?: { name: string; x: number; y: number; properties?: { name: string; value: string }[] }[]
}
const map = JSON.parse(readFileSync('public/maps/town.json', 'utf8')) as {
  width: number
  height: number
  tilewidth: number
  layers: Layer[]
}
const layer = (n: string) => {
  const l = map.layers.find((x) => x.name === n)
  if (!l) throw new Error(`missing layer ${n}`)
  return l
}
const T = map.tilewidth
const triggers = () =>
  (layer('triggers').objects ?? []).filter((o) => o.name !== 'spawn').map((o) => ({
    loc: o.properties?.find((p) => p.name === 'location')?.value,
    x: Math.floor(o.x / T),
    y: Math.floor(o.y / T),
  }))

describe('town map', () => {
  it('has the contract layers and exact trigger locations', () => {
    expect(map.layers.map((l) => l.name)).toEqual(expect.arrayContaining(['ground', 'buildings', 'triggers']))
    expect(new Set(triggers().map((t) => t.loc))).toEqual(new Set(['home', 'konbini', 'office', 'super']))
  })
  it('has a spawn object', () => {
    expect(layer('triggers').objects?.some((o) => o.name === 'spawn') ?? false).toBe(true)
  })
  it('every trigger is reachable from spawn', () => {
    const b = layer('buildings').data!
    const blocked = (x: number, y: number) =>
      x < 0 || y < 0 || x >= map.width || y >= map.height || (b[y * map.width + x] ?? 0) !== 0
    const sp = layer('triggers').objects!.find((o) => o.name === 'spawn')!
    const start = { x: Math.floor(sp.x / T), y: Math.floor(sp.y / T) }
    const seen = new Set([`${start.x},${start.y}`])
    const q = [start]
    while (q.length) {
      const p = q.shift()!
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const n = { x: p.x + dx, y: p.y + dy }
        if (blocked(n.x, n.y) || seen.has(`${n.x},${n.y}`)) continue
        seen.add(`${n.x},${n.y}`)
        q.push(n)
      }
    }
    for (const t of triggers()) expect(seen.has(`${t.x},${t.y}`), t.loc).toBe(true)
  })
})
