import { beforeAll, describe, expect, it } from 'vitest'
import type { Tokenizer, IpadicFeatures } from 'kuromoji'
import { getTokenizer, tokenize } from '../../src/lang/tokenizer'
import { numberForms } from '../../src/lang/normalize'

let t: Tokenizer<IpadicFeatures>
beforeAll(async () => {
  t = await getTokenizer()
}, 60000)

describe('tokenize', () => {
  it('tokenizes a sentence', () => {
    const toks = tokenize(t, '袋はご利用ですか')
    expect(toks.map((x) => x.surface)).toEqual(['袋', 'は', 'ご', '利用', 'です', 'か'])
    expect(toks.map((x) => x.reading)).toEqual(['ふくろ', 'は', 'ご', 'りよう', 'です', 'か'])
    expect(toks.map((x) => x.content)).toEqual([true, false, true, true, false, false])
  })
  it('gives base and ruby', () => {
    expect(tokenize(t, '食べます')[0]).toMatchObject({
      surface: '食べ', base: '食べる', reading: 'たべ',
      ruby: [{ text: '食', rt: 'た' }, { text: 'べ' }],
    })
  })
  it('override applies to a single token', () => {
    expect(tokenize(t, '今日は', { 今日: 'こんにち' })[0]?.reading).toBe('こんにち')
  })
  it('override merges multiple tokens', () => {
    expect(tokenize(t, '一日中').length).toBeGreaterThan(1)
    const toks = tokenize(t, '一日中', { 一日中: 'いちにちじゅう' })
    expect(toks).toHaveLength(1)
    expect(toks[0]).toMatchObject({ surface: '一日中', reading: 'いちにちじゅう', base: '一日中', content: true })
  })
})

describe('numberForms with real tokens', () => {
  it('keeps digits and spells them out', () => {
    expect(numberForms(tokenize(t, '430円')).sort()).toEqual(['430えん', 'よんひゃくさんじゅうえん'].sort())
  })
  it('none without digits', () => expect(numberForms(tokenize(t, '大丈夫です'))).toEqual([]))
})

describe('時＋分 followed by の', () => {
  // kuromoji reads 分の as ぶんの (三分の一), which also splits the key of a `readings:` pin
  it('a pinned time still merges before の', async () => {
    const tk = await getTokenizer()
    for (const [time, kana] of [['八時十分', 'はちじじゅっぷん'], ['八時五十九分', 'はちじごじゅうきゅうふん']] as const) {
      const toks = tokenize(tk, `${time}の電車`, { [time]: kana })
      expect(toks.map((t) => [t.surface, t.reading])).toEqual([[time, kana], ['の', 'の'], ['電車', 'でんしゃ']])
    }
  })
  it('splits 分の after an hour, not in a fraction', async () => {
    const tk = await getTokenizer()
    expect(tokenize(tk, '8時10分の電車').map((t) => t.surface)).toContain('分')
    expect(tokenize(tk, '三分の一').map((t) => t.surface)).toEqual(['三', '分の', '一'])
  })
})

describe('脅かす', () => {
  it('reads おどかす by default, in any form', async () => {
    const tk = await getTokenizer()
    expect(tokenize(tk, '脅かす')[0]).toMatchObject({ reading: 'おどかす', base: '脅かす', ruby: [{ text: '脅', rt: 'おど' }, { text: 'かす' }] })
    expect(tokenize(tk, '脅かさないで')[0]?.reading).toBe('おどかさ')
    expect(tokenize(tk, '脅かし')[0]?.reading).toBe('おどかし')
  })
  it('can still be pinned おびやかす', async () => {
    const tk = await getTokenizer()
    expect(tokenize(tk, '脅かす', { 脅かす: 'おびやかす' })[0]?.reading).toBe('おびやかす')
  })
})

describe('十分の with no hour before it', () => {
  const read = (text: string) => tokenize(t, text).map((x) => [x.surface, x.reading])
  it('is ten minutes (じゅっぷん)', () => {
    for (const next of ['休憩', '遅れ', '時間']) {
      expect(read(`十分の${next}`).slice(0, 3), next).toEqual([['十', 'じゅっ'], ['分', 'ぷん'], ['の', 'の']])
    }
  })
  it('stays a fraction before a numeral', () => {
    for (const text of ['十分の一', '十分の三', '十分の1']) expect(read(text).slice(0, 2), text).toEqual([['十', 'じゅう'], ['分の', 'ぶんの']])
  })
  it('stays じゅうぶん before a noun of sufficiency', () => {
    for (const next of ['理由', '睡眠', '準備']) expect(read(`十分の${next}`)[0], next).toEqual(['十分', 'じゅうぶん'])
  })
  it('leaves a clock time alone', () => {
    expect(read('三時十分の電車').slice(2, 5)).toEqual([['十', 'じゅう'], ['分', 'ふん'], ['の', 'の']])
  })
  it('can be pinned either way', () => {
    for (const kana of ['じゅうぶん', 'じっぷん']) {
      expect(tokenize(t, '十分の休憩', { 十分: kana })[0]).toMatchObject({ surface: '十分', reading: kana })
    }
  })
})

describe('digits before 分の', () => {
  const read = (text: string) => tokenize(t, text).map((x) => [x.surface, x.reading])
  it('is the minute counter, ぷん or ふん by the last digit', () => {
    expect(read('10分の休憩').slice(1, 3)).toEqual([['分', 'ぷん'], ['の', 'の']])
    expect(read('5分の遅れ').slice(1, 3)).toEqual([['分', 'ふん'], ['の', 'の']])
    expect(read('１０分の休憩').slice(2, 4)).toEqual([['分', 'ぷん'], ['の', 'の']])
    expect(read('8時10分の電車').slice(3, 5)).toEqual([['分', 'ぷん'], ['の', 'の']])
  })
  it('stays a fraction before a numeral', () => {
    for (const text of ['10分の1', '3分の2', '10分の一']) expect(read(text)[1], text).toEqual(['分の', 'ぶんの'])
  })
})

describe('digits before 分 with no の', () => {
  const read = (text: string) => tokenize(t, text).map((x) => [x.surface, x.reading])
  it('is ぷん or ふん by the last digit, alone or before anything', () => {
    for (const text of ['10分', '10分で着く', '10分かかる', '10分ほど', '30分以上']) expect(read(text)[1], text).toEqual(['分', 'ぷん'])
    expect(read('１０分で着く')[2]).toEqual(['分', 'ぷん'])
    expect(read('1分1秒')[1]).toEqual(['分', 'ぷん'])
    expect(read('5分かかる')[1]).toEqual(['分', 'ふん'])
    expect(read('10分間')[1]).toEqual(['分間', 'ぷんかん'])
    expect(read('5分間')[1]).toEqual(['分間', 'ふんかん'])
  })
})

describe('五分の with no hour before it', () => {
  const read = (text: string) => tokenize(t, text).map((x) => [x.surface, x.reading])
  it('is five minutes (ごふんの)', () => {
    expect(read('五分の遅れ').slice(0, 3)).toEqual([['五', 'ご'], ['分', 'ふん'], ['の', 'の']])
    expect(read('十五分の休憩').slice(2, 4)).toEqual([['分', 'ふん'], ['の', 'の']])
  })
  it('stays a fraction before a numeral', () => {
    for (const text of ['五分の一', '五分の二', '五分の1']) expect(read(text)[1], text).toEqual(['分の', 'ぶんの'])
  })
  it('leaves 五分五分 alone', () => expect(read('五分五分の勝負')[0]).toEqual(['五分五分', 'ごぶごぶ']))
})

describe('kanji minutes before の with no hour', () => {
  const read = (text: string) => tokenize(t, text).map((x) => x.reading).join('')
  it.each([
    ['一分の遅れ', 'いっぷんのおくれ'], ['二分の休憩', 'にふんのきゅうけい'], ['三分の休憩', 'さんぷんのきゅうけい'],
    ['四分の休憩', 'よんぷんのきゅうけい'], ['六分の遅れ', 'ろっぷんのおくれ'], ['七分の遅れ', 'ななふんのおくれ'],
    ['八分の遅れ', 'はっぷんのおくれ'], ['九分の遅れ', 'きゅうふんのおくれ'], ['十分の遅れ', 'じゅっぷんのおくれ'],
    ['二十分の休憩', 'にじゅっぷんのきゅうけい'], ['十一分の遅れ', 'じゅういっぷんのおくれ'],
    ['二十九分の遅れ', 'にじゅうきゅうふんのおくれ'], ['三十分の休憩', 'さんじゅっぷんのきゅうけい'], ['数分の遅れ', 'すうふんのおくれ'],
  ])('%s', (text, reading) => expect(read(text)).toBe(reading))
  it('stays a fraction before a numeral', () => {
    for (const [text, reading] of [['三分の一', 'さんぶんのいち'], ['四分の三', 'よんぶんのさん'], ['九分の一', 'きゅうぶんのいち'], ['百分の一', 'ひゃくぶんのいち']] as const)
      expect(read(text), text).toBe(reading)
    for (const text of ['一分の1', '三分の２', '八分の五', '十分の一']) expect(tokenize(t, text).map((x) => x.surface), text).toContain('分の')
  })
  it('leaves the words that are not minutes', () => {
    expect(read('十分の理由')).toBe('じゅうぶんのりゆう')
    expect(read('九分九厘')).not.toContain('きゅうふん')
  })
})

describe('Latin-letter words', () => {
  it('keep their surface as the reading, with no ruby', () => {
    const toks = tokenize(t, 'rainy season、Good luck!とLINE').filter((x) => /^[A-Za-z]+$/.test(x.surface))
    expect(toks.map((x) => x.reading)).toEqual(['rainy', 'season', 'Good', 'luck', 'LINE'])
    for (const x of toks) expect(x.ruby).toEqual([{ text: x.surface }])
  })
  it('can still be pinned', () => {
    expect(tokenize(t, 'LINE', { LINE: 'ライン' })[0]?.reading).toBe('ライン')
  })
})
