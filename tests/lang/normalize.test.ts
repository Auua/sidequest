import { describe, expect, it } from 'vitest'
import { matchAnswer, normalizeAnswer, type AcceptedAnswer } from '../../src/lang/normalize'

describe('normalizeAnswer', () => {
  it('strips punctuation', () => expect(normalizeAnswer('いいえ、大丈夫です。')).toBe('いいえ大丈夫です'))
  it('strips whitespace and full-width', () => expect(normalizeAnswer('　大丈夫です！ ')).toBe('大丈夫です'))
  it('katakana to hiragana', () => expect(normalizeAnswer('イイエ')).toBe('いいえ'))
  it('romaji to hiragana', () => expect(normalizeAnswer('iie')).toBe('いいえ'))
  it('keeps long vowel mark', () => expect(normalizeAnswer('コーヒー')).toBe('こーひー'))
})

describe('matchAnswer', () => {
  const accepted: AcceptedAnswer[] = [
    { raw: '大丈夫です', norm: '大丈夫です', readingNorm: 'だいじょうぶです' },
  ]
  it('matches reading', () => expect(matchAnswer('だいじょうぶです', accepted)).toBe(true))
  it('matches with punctuation', () => expect(matchAnswer('大丈夫です。', accepted)).toBe(true))
  it('matches romaji', () => expect(matchAnswer('daijoubudesu', accepted)).toBe(true))
  it('rejects partial', () => expect(matchAnswer('大丈夫', accepted)).toBe(false))
})
