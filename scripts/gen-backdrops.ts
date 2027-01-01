// npm run gen-backdrops: writes public/backdrops/<place>.svg from content/places.yaml (1280x720, style D colours).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parsePlacesYaml } from '../src/content/schema'

const OUT = 'public/backdrops'
// Colours are keyed by place id so adding a place never recolours another.
const GRADIENTS: Record<string, [string, string]> = {
  aquarium: ['#d3f0eb', '#8fc79a'],
  zoo: ['#f4f1fa', '#ffd23f'],
  'station-shops': ['#d3f0eb', '#f4f1fa'],
  'post-office': ['#f7d4d4', '#ffffff'],
  clinic: ['#d9f0dd', '#ffffff'],
  pharmacy: ['#d6e9fa', '#f2f9ff'],
  cafe: ['#e8cfb0', '#b98a5e'],
  'clothes-shop': ['#f6ecdc', '#e3d2b8'],
  izakaya: ['#e9b79a', '#8a3b2e'],
  bakery: ['#fff1d0', '#e8b95c'],
  park: ['#cfe8c4', '#7fb27a'],
  restaurant: ['#f0c9b0', '#a8453a'],
  jikka: ['#f3e3c3', '#b9915f'],
  'jikka-shop': ['#e4f1d4', '#f2d9a6'],
  shrine: ['#e8f0e0', '#c2402f'],
  gym: ['#d6e9fa', '#7d8fb3'],
  'coin-laundry': ['#eaf4fb', '#a9cfe6'],
  shinkansen: ['#dfeaf5', '#9db3cc'],
  'city-hall': ['#e6e8ee', '#a7afc2'],
  bank: ['#e3efe0', '#9bb89a'],
  dentist: ['#e2f3f6', '#ffffff'],
  'hair-salon': ['#f6dde6', '#e7a9bd'],
  depato: ['#f3e4ec', '#d9b8c8'],
  'train-local': ['#dbe9f3', '#b9c9a7'],
  'haruto-home': ['#f5e8d3', '#c9a47a'],
  'lost-found': ['#e8eef5', '#b3bfd0'],
  zeimusho: ['#e9e6dc', '#b5ae98'],
  cinema: ['#4a4368', '#c9b6d9'],
  taxi: ['#c9d3e0', '#f2d675'],
  'miwa-flat': ['#f7efdc', '#cfe0c3'],
  washokuya: ['#f1e6d2', '#a9845c'],
  temple: ['#e4e9dc', '#8d7b62'],
  'soba-ya': ['#efe5d3', '#6f5a43'],
  'wedding-hall': ['#f4ede4', '#a88f6a'],
  'bike-shop': ['#e8efe4', '#4f6b55'],
  'showroom': ['#eef1f5', '#5a6b80'],
  'school-field': ['#e9f2df', '#7a8f4f'],
  'riverside': ['#e4f0f2', '#4f7f8f'],
  'denki-store': ['#eef3f8', '#3d6fa8'],
  'planetarium': ['#2b2f5a', '#8fa3d9'],
  'library': ['#f1ece2', '#6b5a48'],
  'jikka-fields': ['#e6f2d8', '#5f8a3f'],
  'bodaiji': ['#ece8df', '#6f6552'],
  'beach': ['#d8eef7', '#e9d9b0'],
}
const FALLBACK: [string, string] = ['#d3f0eb', '#f4f1fa']

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const backdropSvg = (id: string, name: string): string => {
  const [top, bottom] = GRADIENTS[id] ?? FALLBACK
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
Object.entries(places).forEach(([id, p]) => writeFileSync(join(OUT, `${id}.svg`), backdropSvg(id, p.name)))
console.log(`wrote ${Object.keys(places).length} backdrop(s) to ${OUT}/`)
