import { describe, expect, it } from 'vitest'
import jmdict from '../fixtures/jmdict-mini.json'
import kanjidic from '../fixtures/kanjidic-mini.json'
import { buildDictIndex, lookup, type JmdictJson, type KanjidicJson } from '../../src/lang/dict'

const ix = buildDictIndex(jmdict as JmdictJson, kanjidic as KanjidicJson)

describe('dict index', () => {
  it('exact kana match wins over common', () => {
    expect(lookup(ix, '上手', 'うわて')?.kana[0]).toBe('うわて')
  })
  it('common wins when nothing matches exactly', () => {
    expect(lookup(ix, '上手', 'x')?.kana[0]).toBe('じょうず')
  })
  it('returns senses and kanjiInfo', () => {
    const e = lookup(ix, '食べる', 'たべ')
    expect(e?.senses[0]?.gloss).toContain('to eat')
    const k = e?.kanjiInfo[0]
    expect(k?.literal).toBe('食')
    expect(k?.on).toEqual(['ショク'])
    expect(k?.kun).toEqual(['た.べる'])
    expect(k?.meanings).toContain('eat')
    expect(k?.meanings).not.toContain('manger')
    expect(k?.jlpt).toBe(4)
  })
  it('indexes by kana too', () => {
    expect(lookup(ix, 'ふくろ', 'ふくろ')?.kanji[0]).toBe('袋')
  })
  it('returns undefined for unknown words', () => {
    expect(lookup(ix, '未知', 'みち')).toBeUndefined()
  })
})
