import { toHiragana } from 'wanakana'
import type { RubySeg } from '../content/compiled'

const KANJI = /[㐀-䶿一-鿿々]/
const RUN = /([㐀-䶿一-鿿々]+)|([^㐀-䶿一-鿿々]+)/g

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function splitRuby(surface: string, reading: string): RubySeg[] {
  if (!KANJI.test(surface)) return [{ text: surface }]
  const runs: { text: string; kanji: boolean }[] = []
  for (const m of surface.matchAll(RUN)) {
    runs.push({ text: m[0], kanji: m[1] !== undefined })
  }
  const pattern = runs.map((r) => (r.kanji ? '(.+?)' : escapeRe(toHiragana(r.text, { convertLongVowelMark: false })))).join('')
  const match = new RegExp(`^${pattern}$`).exec(reading)
  if (!match) return [{ text: surface, rt: reading }]
  let g = 1
  return runs.map((r) => (r.kanji ? { text: r.text, rt: match[g++] } : { text: r.text }))
}
