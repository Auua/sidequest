// npm run gen-backdrops: writes public/backdrops/<place>.svg from content/places.yaml (1280x720, style D colours).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parsePlacesYaml } from '../src/content/schema'

const OUT = 'public/backdrops'
const GRADIENTS = [
  ['#d3f0eb', '#8fc79a'],
  ['#f4f1fa', '#ffd23f'],
  ['#d3f0eb', '#f4f1fa'],
]

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const backdropSvg = (name: string, i: number): string => {
  const [top, bottom] = GRADIENTS[i % GRADIENTS.length]!
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <rect x="24" y="24" width="1232" height="672" rx="26" fill="none" stroke="#2a2440" stroke-width="5"/>
  <text x="640" y="240" text-anchor="middle" font-family="DotGothic16, monospace" font-size="96" letter-spacing="12" fill="#1d1a2e">${esc(name)}</text>
</svg>
`
}

const { places } = parsePlacesYaml(readFileSync('content/places.yaml', 'utf8'))
mkdirSync(OUT, { recursive: true })
Object.entries(places).forEach(([id, p], i) => writeFileSync(join(OUT, `${id}.svg`), backdropSvg(p.name, i)))
console.log(`wrote ${Object.keys(places).length} backdrop(s) to ${OUT}/`)
