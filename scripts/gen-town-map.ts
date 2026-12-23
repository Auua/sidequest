// Builds public/maps/town.json (Tiled JSON) from the ASCII layout below.
// Legend: . grass, # path, H/K/O/S/R/F/B walls (home/konbini/office/super/ramen/famires/sento),
// h/k/o/s/r/f/b door = trigger (door tile sits in `ground`, so it is walkable), @ spawn.
// Layers: ground, buildings (collision), outline (2px frame on building outer edges), triggers, labels (roof names).
import { mkdirSync, writeFileSync } from 'node:fs'

const LAYOUT = [
  '..............................',
  '..HHHHH....KKKKK....OOOOOO....',
  '..HHHHH....KKKKK....OOOOOO....',
  '..HHHHH....KKKKK....OOOOOO....',
  '..HHhHH....KKkKK....OOoOOO....',
  '....#........#........#.......',
  '..##########################..',
  '........#.....................',
  '..BBBBB.#.............RRRRR...',
  '..BBBBB.#....SSSSSSS..RRRRR...',
  '..BBBBB.#....SSSSSSS..RRRRR...',
  '..BBbBB.#....SSSSSSS..RRrRR...',
  '....#...#....SSSsSSS....#.....',
  '....#...#.......#.......#.....',
  '..##########################..',
  '....#.FFFFF........#..EEEEE...',
  '....#.FFFFF........@..EEEEE...',
  '....#.FFFFF........#..EEeEE...',
  '....#.FFfFF........######.....',
  '....#####.....................',
]
const W = 30, H = LAYOUT.length
// GIDs = tileset index + 1 (see gen-placeholder-tiles.ts for the tileset layout).
const GRASS = 1, PATH = 2
const BUILDING = ['H', 'K', 'O', 'S', 'R', 'F', 'E', 'B'] as const
/** Tileset colour set per building (index into the 4 wall/roof/door sets); R and F reuse the home and super colours. */
const STYLE: Record<string, number> = { H: 0, K: 1, O: 2, S: 3, R: 0, F: 3, E: 2, B: 1 }
const DOOR = 3, WALL = 9, WINDOW = 13, ROOF = 17, SIGN = 21, OUTLINE = 25
/** Konbini shop-sign row, counted from the roof row. */
const SIGN_ROW: Record<string, number> = { K: 1 }
// Window rows, counted from the roof row (0); windows sit on every other column (1, 3, 5, …).
const WINDOW_ROWS: Record<string, number[]> = { H: [2], K: [2], O: [1, 2], S: [2], R: [2], F: [2], E: [1], B: [2] }
const LOC: Record<string, string> = { h: 'home', k: 'konbini', o: 'office', s: 'super', r: 'ramen', f: 'famires', e: 'station', b: 'sento' }
/** Name shown on each building's roof (labels layer). */
const NAME: Record<string, string> = { H: 'アパート', K: 'コンビニ', O: '会社', S: 'スーパー', R: 'ラーメン屋', F: 'ファミレス', E: '駅', B: '銭湯' }

/** Building letter owning a cell (its walls/roof or its door), or undefined for open ground. */
const owner = (x: number, y: number): string | undefined => {
  const ch = LAYOUT[y]?.[x]
  if (!ch) return undefined
  const up = ch.toUpperCase()
  return (BUILDING as readonly string[]).includes(up) ? up : undefined
}
const top: Record<string, { x: number; y: number }> = {}
LAYOUT.forEach((row, y) => [...row].forEach((_, x) => {
  const b = owner(x, y)
  if (b && !top[b]) top[b] = { x, y }
}))

const ground: number[] = [], buildings: number[] = [], outline: number[] = []
const objects: object[] = []
let id = 1
LAYOUT.forEach((row, y) => {
  if (row.length !== W) throw new Error(`row ${y} has width ${row.length}`)
  ;[...row].forEach((ch, x) => {
    let g = GRASS, b = 0, o = 0
    const own = owner(x, y)
    if (ch === '#' || ch === '@') g = PATH
    if (own) {
      const i = STYLE[own]!
      const rx = x - top[own]!.x, ry = y - top[own]!.y
      if (LOC[ch]) {
        g = DOOR + i // door tile sits in `ground`, so it is walkable
        objects.push({
          id: id++, name: LOC[ch], type: 'trigger', point: true, x: x * 16 + 8, y: y * 16 + 8,
          properties: [{ name: 'location', type: 'string', value: LOC[ch] }],
        })
      } else if (ry === 0) b = ROOF + i
      else if (SIGN_ROW[own] === ry) b = SIGN
      else b = (WINDOW_ROWS[own]!.includes(ry) && rx % 2 === 1 ? WINDOW : WALL) + i
      // Outline only on the building's outer edges: 1 top, 2 right, 4 bottom, 8 left.
      const mask = (owner(x, y - 1) !== own ? 1 : 0) | (owner(x + 1, y) !== own ? 2 : 0) | (owner(x, y + 1) !== own ? 4 : 0) | (owner(x - 1, y) !== own ? 8 : 0)
      if (mask) o = OUTLINE + mask
    }
    if (ch === '@') objects.push({ id: id++, name: 'spawn', type: 'spawn', point: true, x: x * 16 + 8, y: y * 16 + 8 })
    ground.push(g)
    buildings.push(b)
    outline.push(o)
  })
})
// One label per building, centred on its roof row.
const labels: object[] = []
for (const b of BUILDING) {
  const t = top[b]
  if (!t) continue
  let w = 0
  while (owner(t.x + w, t.y) === b) w++
  labels.push({
    id: id++, name: b, type: 'label', point: true, x: (t.x + w / 2) * 16, y: t.y * 16 + 8,
    properties: [{ name: 'text', type: 'string', value: NAME[b] }],
  })
}
const tl = (lid: number, name: string, data: number[]) => ({
  id: lid, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data,
})
const map = {
  type: 'map', version: '1.10', tiledversion: '1.10.0', orientation: 'orthogonal', renderorder: 'right-down',
  width: W, height: H, tilewidth: 16, tileheight: 16, infinite: false, nextlayerid: 6, nextobjectid: id,
  layers: [
    tl(1, 'ground', ground),
    tl(2, 'buildings', buildings),
    tl(4, 'outline', outline),
    { id: 3, name: 'triggers', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects },
    { id: 5, name: 'labels', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: labels },
  ],
  tilesets: [{
    firstgid: 1, name: 'placeholder', image: '../assets/tiles/placeholder.png', imagewidth: 128, imageheight: 80,
    tilewidth: 16, tileheight: 16, tilecount: 40, columns: 8, margin: 0, spacing: 0,
  }],
}
mkdirSync('public/maps', { recursive: true })
writeFileSync('public/maps/town.json', JSON.stringify(map))
console.log('wrote public/maps/town.json')
