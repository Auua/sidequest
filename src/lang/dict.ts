// Build-time only (node). Do not import from browser code.
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { toHiragana } from 'wanakana'
import type { DictEntry, KanjiInfo } from '../content/compiled'

export type JmdictWord = {
  id: string
  kanji: { text: string; common?: boolean }[]
  kana: { text: string; common?: boolean }[]
  sense: { partOfSpeech: string[]; gloss: { text: string }[] }[]
}
export type JmdictJson = { words: JmdictWord[] }

export type KanjidicChar = {
  literal: string
  misc?: { jlptLevel?: number }
  readingMeaning?: {
    groups: {
      readings: { type: string; value: string }[]
      meanings: { lang: string; value: string }[]
    }[]
  }
}
export type KanjidicJson = { characters: KanjidicChar[] }

export type DictIndex = {
  byText: Map<string, JmdictWord[]>
  kanji: Map<string, KanjiInfo>
}

const hira = (s: string): string => toHiragana(s, { convertLongVowelMark: false })

function kanjiRecord(c: KanjidicChar): KanjiInfo {
  const groups = c.readingMeaning?.groups ?? []
  const info: KanjiInfo = {
    literal: c.literal,
    meanings: groups.flatMap((g) => g.meanings.filter((m) => m.lang === 'en').map((m) => m.value)),
    on: groups.flatMap((g) => g.readings.filter((r) => r.type === 'ja_on').map((r) => r.value)),
    kun: groups.flatMap((g) => g.readings.filter((r) => r.type === 'ja_kun').map((r) => r.value)),
  }
  const jlpt = c.misc?.jlptLevel
  if (jlpt !== undefined) info.jlpt = jlpt
  return info
}

export function buildDictIndex(jmdict: JmdictJson, kanjidic: KanjidicJson): DictIndex {
  const byText = new Map<string, JmdictWord[]>()
  const add = (text: string, w: JmdictWord): void => {
    const list = byText.get(text)
    if (!list) byText.set(text, [w])
    else if (!list.includes(w)) list.push(w)
  }
  for (const w of jmdict.words) {
    for (const k of w.kanji) add(k.text, w)
    for (const k of w.kana) add(k.text, w)
  }
  const kanji = new Map<string, KanjiInfo>()
  for (const c of kanjidic.characters) kanji.set(c.literal, kanjiRecord(c))
  return { byText, kanji }
}

export type LookupOptions = { /** Only consider candidates this returns true for. */ filter?: (w: JmdictWord) => boolean }

/** True when some sense of `w` has a part of speech starting with `pos` (e.g. 'pref'). */
export const hasPos = (w: JmdictWord, pos: string): boolean => w.sense.some((s) => s.partOfSpeech.some((p) => p === pos || p.startsWith(`${pos}-`)))

export function lookup(ix: DictIndex, base: string, reading: string, opts: LookupOptions = {}): DictEntry | undefined {
  const all = ix.byText.get(base)
  const cands = opts.filter ? all?.filter(opts.filter) : all
  if (!cands || cands.length === 0) return undefined
  const r = hira(reading)
  const w =
    cands.find((c) => c.kana.some((k) => hira(k.text) === r)) ??
    cands.find((c) => c.kanji.some((k) => k.common) || c.kana.some((k) => k.common)) ??
    cands[0]
  if (!w) return undefined
  const kanjiInfo: KanjiInfo[] = []
  for (const ch of w.kanji[0]?.text ?? '') {
    const k = ix.kanji.get(ch)
    if (k) kanjiInfo.push(k)
  }
  return {
    id: w.id,
    kanji: w.kanji.map((k) => k.text),
    kana: w.kana.map((k) => k.text),
    senses: w.sense.map((s) => ({ pos: s.partOfSpeech, gloss: s.gloss.map((g) => g.text) })),
    kanjiInfo,
  }
}

export async function loadDictIndex(): Promise<DictIndex> {
  const jm = 'data/raw/jmdict-eng.json'
  const kd = 'data/raw/kanjidic2-en.json'
  if (!existsSync(jm) || !existsSync(kd)) throw new Error('Run npm run fetch-data first')
  const jmdict = JSON.parse(await readFile(jm, 'utf8')) as JmdictJson
  const kanjidic = JSON.parse(await readFile(kd, 'utf8')) as KanjidicJson
  return buildDictIndex(jmdict, kanjidic)
}
