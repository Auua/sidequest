// Writes an ORIGINAL placeholder tileset (16px tiles, 8 columns x 2 rows).
// Index: 0 grass, 1 path, 2 door, 3-6 walls H/K/O/S, 8-11 roofs H/K/O/S.
import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const T = 16, COLS = 8, ROWS = 2
const W = T * COLS, H = T * ROWS
type RGB = [number, number, number]
const px = new Uint8Array(W * H * 4)
const set = (x: number, y: number, c: RGB) => {
  const i = (y * W + x) * 4
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255
}
const tile = (idx: number, f: (x: number, y: number) => RGB) => {
  const ox = (idx % COLS) * T, oy = Math.floor(idx / COLS) * T
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(ox + x, oy + y, f(x, y))
}
const grass: RGB = [96, 168, 80], grass2: RGB = [84, 150, 70]
tile(0, (x, y) => ((x * 7 + y * 13) % 11 === 0 ? grass2 : grass))
tile(1, (x, y) => ((x + y * 3) % 9 === 0 ? [190, 165, 120] : [208, 184, 140]))
tile(2, (x, y) => (x < 2 || x > 13 || y < 1 ? [90, 56, 30] : (x === 11 && y === 8 ? [240, 210, 80] : [140, 90, 50])))
const wall: RGB[] = [[230, 200, 180], [120, 190, 230], [190, 190, 200], [150, 220, 140]]
const roof: RGB[] = [[200, 70, 60], [60, 90, 200], [90, 90, 110], [60, 150, 70]]
wall.forEach((c, i) =>
  tile(3 + i, (x, y) => (y % 8 === 7 || x === 0 ? c.map((v) => v - 30) as RGB : (x > 3 && x < 12 && y > 3 && y < 10 && !(x === 7 || x === 8) ? [150, 210, 240] : c))),
)
roof.forEach((c, i) => tile(8 + i, (_x, y) => (y % 4 === 3 ? c.map((v) => v - 40) as RGB : c)))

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
