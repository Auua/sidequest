// Writes an ORIGINAL placeholder tileset (16px tiles, 8 columns x 5 rows). Layout is shared with gen-town-map.ts:
//   0 grass, 1 path, 2-5 doors H/K/O/S (door on that building's wall colour)
//   8-11 plain walls H/K/O/S, 12-15 walls with a window H/K/O/S, 16-19 roofs H/K/O/S, 20 konbini sign band
//   24-39 outline overlay: 24 + mask, mask bits 1 top / 2 right / 4 bottom / 8 left (transparent elsewhere).
// Building tiles carry no outline of their own, so neighbours join without seams; the `outline` layer draws
// the 2px frame on a building's outer edges only.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const T = 16, COLS = 8, ROWS = 5
const W = T * COLS, H = T * ROWS
type RGB = [number, number, number]
const px = new Uint8Array(W * H * 4)
const set = (x: number, y: number, c: RGB | null) => {
  const i = (y * W + x) * 4
  if (!c) { px[i + 3] = 0; return }
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255
}
const tile = (idx: number, f: (x: number, y: number) => RGB | null) => {
  const ox = (idx % COLS) * T, oy = Math.floor(idx / COLS) * T
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(ox + x, oy + y, f(x, y))
}
// Palette: visual direction D (soft pixel, high contrast); 2px frame outlines on building edges, doors and windows.
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const FRAME = hex('#2a2440')
const LAWN = hex('#8fc79a'), LAWN_DARK = hex('#84bd8f')
const PATH = hex('#f1e3c2'), PATH_DOT = hex('#e4d2a9')
const DOOR = hex('#9b6a43'), KNOB = hex('#ffd23f'), WINDOW = hex('#bfe8f5'), GLINT = hex('#ffffff')
const edge = (x: number, y: number, x0 = 0, y0 = 0, x1 = T - 1, y1 = T - 1) =>
  x >= x0 && x <= x1 && y >= y0 && y <= y1 && (x - x0 < 2 || x1 - x < 2 || y - y0 < 2 || y1 - y < 2)
const inside = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1
const shade = (c: RGB, d: number): RGB => c.map((v) => Math.max(0, Math.min(255, v + d))) as RGB

// home (red roof / peach wall), konbini (teal / white), office (indigo / pale blue), super (orange / cream)
const wall: RGB[] = ['#ffe2d8', '#ffffff', '#dfe7f7', '#fff4d6'].map(hex)
const roof: RGB[] = ['#e2574c', '#128a7d', '#4f63a8', '#f08a2a'].map(hex)

tile(0, (x, y) => ((x < 8) !== (y < 8) ? LAWN_DARK : LAWN))
tile(1, (x, y) => ((x === 3 && y === 4) || (x === 11 && y === 10) || (x === 7 && y === 13) ? PATH_DOT : PATH))
// Doors: brown door with a frame outline, rounded top, yellow knob, on the building's own wall colour.
wall.forEach((c, i) =>
  tile(2 + i, (x, y) => {
    if (!inside(x, y, 3, 2, 12, 15)) return c
    if ((x === 3 || x === 12) && y === 2) return c // rounded top corners
    if (x < 5 || x > 10 || y < 4) return FRAME
    if (inside(x, y, 9, 9, 9, 10)) return KNOB
    return DOOR
  }),
)
// Plain walls: flat colour, no outline, so a row of them reads as one wall.
wall.forEach((c, i) => tile(8 + i, () => c))
// Window walls: a 2px-outlined window with a glint, inset from the tile edge.
wall.forEach((c, i) =>
  tile(12 + i, (x, y) => {
    if (edge(x, y, 3, 3, 12, 12)) return FRAME
    if (inside(x, y, 5, 5, 6, 6)) return GLINT
    if (inside(x, y, 5, 5, 10, 10)) return x === 8 || y === 8 ? FRAME : WINDOW
    return c
  }),
)
// Roofs: highlight band, shingle line, and the 2px frame line where the roof meets the wall.
roof.forEach((c, i) =>
  tile(16 + i, (_x, y) => {
    if (y >= 14) return FRAME
    if (y === 8) return shade(c, -40)
    if (y < 4) return shade(c, 24)
    return c
  }),
)
// 20: konbini sign band (teal stripe with a white dash pattern, continuous when tiled side by side).
const SIGN = hex('#128a7d')
tile(20, (x, y) => {
  if (y < 3 || y > 12) return wall[1]!
  if (y === 3 || y === 12) return FRAME
  if ((y === 7 || y === 8) && x % 8 >= 2 && x % 8 <= 5) return wall[1]!
  return SIGN
})
// Outline overlay: 2px frame on the masked sides, transparent elsewhere.
for (let mask = 1; mask < 16; mask++) {
  tile(24 + mask, (x, y) =>
    (mask & 1 && y < 2) || (mask & 2 && x > 13) || (mask & 4 && y > 13) || (mask & 8 && x < 2) ? FRAME : null,
  )
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Buffer) => {
  let c = 0xffffffff
  for (const v of b) c = crcTable[(c ^ v) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Buffer) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(body))
  return Buffer.concat([len, body, c])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6
const raw = Buffer.alloc((W * 4 + 1) * H)
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1)
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
])
mkdirSync('public/assets/tiles', { recursive: true })
writeFileSync('public/assets/tiles/placeholder.png', png)
console.log('wrote public/assets/tiles/placeholder.png')
