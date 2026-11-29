import { describe, expect, it } from 'vitest'
import { splitRuby } from '../../src/lang/ruby'

describe('splitRuby', () => {
  it('splits okurigana', () => {
    expect(splitRuby('食べ', 'たべ')).toEqual([{ text: '食', rt: 'た' }, { text: 'べ' }])
  })
  it('handles leading kana', () => {
    expect(splitRuby('お弁当', 'おべんとう')).toEqual([{ text: 'お' }, { text: '弁当', rt: 'べんとう' }])
  })
  it('handles alternating runs', () => {
    expect(splitRuby('取り消し', 'とりけし')).toEqual([
      { text: '取', rt: 'と' }, { text: 'り' }, { text: '消', rt: 'け' }, { text: 'し' },
    ])
  })
  it('keeps all-kanji whole', () => {
    expect(splitRuby('大丈夫', 'だいじょうぶ')).toEqual([{ text: '大丈夫', rt: 'だいじょうぶ' }])
  })
  it('no kanji means no ruby', () => {
    expect(splitRuby('コーヒー', 'こーひー')).toEqual([{ text: 'コーヒー' }])
  })
  it('falls back on mismatch', () => {
    expect(splitRuby('食べ', 'のみ')).toEqual([{ text: '食べ', rt: 'のみ' }])
  })
})
