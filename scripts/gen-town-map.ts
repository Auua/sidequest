// Builds public/maps/town.json (Tiled JSON) from the ASCII layout below.
// Legend: . grass, # path, H/K/O/S walls (home/konbini/office/super),
// h/k/o/s door = trigger (door tile sits in `ground`, so it is walkable), @ spawn.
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
  '........#.....................',
  '........#....SSSSSSS..........',
  '........#....SSSSSSS..........',
  '........#....SSSSSSS..........',
  '........#....SSSsSSS..........',
  '........#..........#..........',
  '..##########################..',
  '...................#..........',
  '...................@..........',
  '..............................',
  '..............................',
  '..............................',
]
const W = 30, H = LAYOUT.length
const GRASS = 1, PATH = 2, DOOR = 3
const WALL: Record<string, number> = { H: 4, K: 5, O: 6, S: 7 }
const ROOF: Record<string, number> = { H: 9, K: 10, O: 11, S: 12 }
const LOC: Record<string, string> = { h: 'home', k: 'konbini', o: 'office', s: 'super' }

const ground: number[] = [], buildings: number[] = []
const objects: object[] = []
let id = 1
LAYOUT.forEach((row, y) => {
  if (row.length !== W) throw new Error(`row ${y} has width ${row.length}`)
  ;[...row].forEach((ch, x) => {
    let g = GRASS, b = 0
    if (ch === '#' || ch === '@') g = PATH
    else if (WALL[ch]) {
      b = LAYOUT[y - 1]?.[x] === ch ? WALL[ch]! : ROOF[ch]!
    } else if (LOC[ch]) {
      g = DOOR
      objects.push({
        id: id++, name: LOC[ch], type: 'trigger', point: true, x: x * 16 + 8, y: y * 16 + 8,
        properties: [{ name: 'location', type: 'string', value: LOC[ch] }],
      })
    }
    if (ch === '@') objects.push({ id: id++, name: 'spawn', type: 'spawn', point: true, x: x * 16 + 8, y: y * 16 + 8 })
    ground.push(g)
    buildings.push(b)
  })
})
const tl = (lid: number, name: string, data: number[]) => ({
  id: lid, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data,
})
const map = {
  type: 'map', version: '1.10', tiledversion: '1.10.0', orientation: 'orthogonal', renderorder: 'right-down',
  width: W, height: H, tilewidth: 16, tileheight: 16, infinite: false, nextlayerid: 4, nextobjectid: id,
  layers: [
    tl(1, 'ground', ground),
    tl(2, 'buildings', buildings),
    { id: 3, name: 'triggers', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects },
  ],
  tilesets: [{
    firstgid: 1, name: 'placeholder', image: '../assets/tiles/placeholder.png', imagewidth: 128, imageheight: 32,
    tilewidth: 16, tileheight: 16, tilecount: 16, columns: 8, margin: 0, spacing: 0,
  }],
}
mkdirSync('public/maps', { recursive: true })
writeFileSync('public/maps/town.json', JSON.stringify(map))
console.log('wrote public/maps/town.json')
