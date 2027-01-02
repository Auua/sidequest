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
  it('every door has a path tile directly below it', () => {
    const g = layer('ground').data!
    const PATH = 2 // gid, see scripts/gen-town-map.ts
    for (const t of triggers()) expect(g[(t.y + 1) * map.width + t.x], t.loc).toBe(PATH)
  })
  it('labels each building with its Japanese name', () => {
    const names = (layer('labels').objects ?? []).map((o) => o.properties?.find((p) => p.name === 'text')?.value)
    expect(new Set(names)).toEqual(new Set(['アパート', 'コンビニ', '会社', 'スーパー', 'ラーメン屋', 'ファミレス', '駅', '銭湯']))
  })
  it('has ramen and famires doors, each with a path tile below', () => {
    const g = layer('ground').data!
    for (const loc of ['ramen', 'famires']) {
      const t = triggers().find((x) => x.loc === loc)
      expect(t, loc).toBeDefined()
      expect(g[(t!.y + 1) * map.width + t!.x], loc).toBe(2)
    }
  })
  it('labels them ラーメン屋 and ファミレス', () => {
    const names = (layer('labels').objects ?? []).map((o) => o.properties?.find((p) => p.name === 'text')?.value)
    expect(names).toEqual(expect.arrayContaining(['ラーメン屋', 'ファミレス']))
  })
  it('has a station door with a path tile below it', () => {
    const t = triggers().find((x) => x.loc === 'station')
    expect(t).toBeDefined()
    expect(layer('ground').data![(t!.y + 1) * map.width + t!.x]).toBe(2)
  })
  it('labels it 駅', () => {
    const names = (layer('labels').objects ?? []).map((o) => o.properties?.find((p) => p.name === 'text')?.value)
    expect(names).toContain('駅')
  })
  it('has the contract layers and exact trigger locations', () => {
    expect(map.layers.map((l) => l.name)).toEqual(expect.arrayContaining(['ground', 'buildings', 'triggers']))
    expect(new Set(triggers().map((t) => t.loc))).toEqual(new Set(['home', 'konbini', 'office', 'super', 'ramen', 'famires', 'station', 'sento']))
  })
  it('has a sento door (銭湯) with a path tile below it, reachable from the spawn on foot', () => {
    const t = triggers().find((x) => x.loc === 'sento')
    expect(t).toBeDefined()
    expect(layer('ground').data![(t!.y + 1) * map.width + t!.x]).toBe(2)
    const names = (layer('labels').objects ?? []).map((o) => o.properties?.find((p) => p.name === 'text')?.value)
    expect(names).toContain('銭湯')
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
  it('buildings are mostly plain wall: window tiles are a minority of wall tiles', () => {
    // gids (see scripts/gen-placeholder-tiles.ts): plain walls 9-12, window walls 13-16
    const b = layer('buildings').data!
    const plain = b.filter((g) => g >= 9 && g <= 12).length
    const windows = b.filter((g) => g >= 13 && g <= 16).length
    expect(windows).toBeGreaterThan(0)
    expect(windows).toBeLessThan(plain)
  })
  it('outline layer frames only outer edges (no seams inside a building)', () => {
    const b = layer('buildings').data!
    const g = layer('ground').data!
    const o = layer('outline').data!
    const W = map.width
    // A cell is "building" if it has a building tile or a door (ground gids 3-6).
    const inB = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < map.height && ((b[y * W + x] ?? 0) !== 0 || ((g[y * W + x] ?? 0) >= 3 && (g[y * W + x] ?? 0) <= 6))
    let edges = 0
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < W; x++) {
        const gid = o[y * W + x] ?? 0
        if (!inB(x, y)) {
          expect(gid, `outline outside a building at ${x},${y}`).toBe(0)
          continue
        }
        const interior = inB(x, y - 1) && inB(x + 1, y) && inB(x, y + 1) && inB(x - 1, y)
        if (interior) expect(gid, `seam at ${x},${y}`).toBe(0)
        else edges++
      }
    expect(edges).toBeGreaterThan(0)
  })
})
