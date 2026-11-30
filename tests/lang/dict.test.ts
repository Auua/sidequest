import { describe, expect, it } from 'vitest'
import jmdict from '../fixtures/jmdict-mini.json'
import kanjidic from '../fixtures/kanjidic-mini.json'
import { buildDictIndex, entryById, hasPos, lemmaReading, lookup, type JmdictJson, type KanjidicJson } from '../../src/lang/dict'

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

describe('lookup filter', () => {
  it('skips candidates the filter rejects', () => {
    expect(lookup(ix, 'ご', 'ご')?.kanji[0]).toBe('五')
    expect(lookup(ix, 'ご', 'ご', { filter: (w) => hasPos(w, 'pref') })?.kanji[0]).toBe('御')
    expect(lookup(ix, '袋', 'ふくろ', { filter: (w) => hasPos(w, 'pref') })).toBeUndefined()
  })
})

describe('lemmaReading (C1a)', () => {
  it('rebuilds the dictionary-form reading of a conjugated token', () => {
    expect(lemmaReading('空い', 'あい', '空く')).toBe('あく')
    expect(lemmaReading('空い', 'すい', '空く')).toBe('すく')
    expect(lemmaReading('よそっ', 'よそっ', 'よそう')).toBe('よそう')
    expect(lemmaReading('し', 'し', 'する')).toBe('する')
    expect(lemmaReading('食べ', 'たべ', '食べる')).toBe('たべる')
  })
  it('keeps the reading of an uninflected token', () => {
    expect(lemmaReading('袋', 'ふくろ', '袋')).toBe('ふくろ')
  })
  it('gives undefined when the dictionary form cannot be rebuilt in kana', () => {
    expect(lemmaReading('いっ', 'いっ', '行く')).toBeUndefined()
  })
})

describe('lookup: conjugated and kana-only words (C1a)', () => {
  it('matches a conjugated verb on its dictionary-form reading', () => {
    expect(lookup(ix, '空く', 'あく')?.id).toBe('1586270')
    expect(lookup(ix, '空く', 'すく')?.id).toBe('1586265')
  })
  it('ranks kana-only homophones by part of speech, then common, then usually-kana (uk)', () => {
    expect(lookup(ix, 'かご', 'かご')?.id).toBe('1590200')
    expect(lookup(ix, 'よそう', 'よそう', { pos: '動詞' })?.id).toBe('2122340')
    expect(lookup(ix, 'よそう', 'よそう', { pos: '名詞' })?.id).toBe('1543130')
  })
  it('finds an entry by id', () => {
    expect(entryById(ix, '2006560')?.kana).toEqual(['ずつ'])
    expect(entryById(ix, '999')).toBeUndefined()
  })
})
