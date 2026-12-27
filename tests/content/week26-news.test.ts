// The week 26 news items (content/news/day176.yaml … day182.yaml) and day files, compiled with the real dictionary.
// 梅雨前線、北へ (showers Tue and Thu; 梅雨入り maybe this weekend), the 市立図書館's rainy-day おはなし会 (Saturdays in
// June, 十一時), junior-high 定期テスト from tomorrow (sleep and breakfast), 除湿機 sales up (about 二倍; compressor and
// desiccant; 衣類乾燥), 週末、梅雨入りか (about a week early), 関東甲信、梅雨入り (九日 early; rain all weekend;
// slippery stairs and manhole covers), and a rainy Sunday's busy cinema and planetarium.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [176, 177, 178, 179, 180, 181, 182]
const DATES: Record<number, [string, string, string]> = {
  176: ['2027-05-24', '月曜日', '百七十六日目'],
  177: ['2027-05-25', '火曜日', '百七十七日目'],
  178: ['2027-05-26', '水曜日', '百七十八日目'],
  179: ['2027-05-27', '木曜日', '百七十九日目'],
  180: ['2027-05-28', '金曜日', '百八十日目'],
  181: ['2027-05-29', '土曜日', '百八十一日目'],
  182: ['2027-05-30', '日曜日', '百八十二日目'],
}
let build: ContentBuild

beforeAll(async () => {
  if (hasData) build = await fullBuild()
}, 120000)

const item = (day: number) => {
  const n = build.news.find((x) => x.src.day === day)
  if (!n) throw new Error(`no news for day ${day}`)
  return n
}

const words = (day: number) => {
  const { news } = item(day).result
  return [news.headline, ...news.sentences].flatMap((rt) => rt.tokens)
}
const word = (day: number, surface: string) => words(day).find((t) => t.surface === surface)
const all = (day: number, surface: string) => words(day).filter((t) => t.surface === surface)

describe.skipIf(!hasData)('week 26 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('story rulings: showers Tue and Thu; 梅雨入り likely Saturday; declared Sat 29 May; rain all weekend', () => {
    expect(item(176).src.text).toContain('あすの火曜日と、二十七日の木曜日は、にわか雨が降りやすい')
    expect(item(176).src.text).toContain('この週末にも梅雨入りする可能性があります')
    expect(item(180).src.text).toContain('あすにも梅雨入りが発表される可能性があります')
    expect(item(180).src.text).toContain('平年より一週間ほど早い梅雨入り')
    expect(item(181).src.text).toContain('関東甲信地方が梅雨入りしたとみられると発表しました')
    expect(item(181).src.text).toContain('あすの日曜日も一日中雨の見込みです')
    expect(item(182).src.text).toContain('朝から雨が降り続きました')
  })
  it('names no shop, no person and no planetarium programme (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.text).join('')
    expect(text).not.toMatch(/山口|藤井|陽太|七夕|星座|大川/u)
  })
  it('day 176: the 梅雨前線 moving north; humid; showers; pins', () => {
    const { headline } = item(176).src
    expect(headline).toBe('梅雨前線、北へ')
    expect(word(176, '降り')).toMatchObject({ reading: 'ふり', dictId: '1282790' })
    expect(word(176, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(all(176, '梅雨前線').length + all(176, '前線').length).toBeGreaterThanOrEqual(3)
  })
  it('day 177: the library\'s rainy-day おはなし会, Saturdays in June, 十一時, free; pins', () => {
    const { headline, text } = item(177).src
    expect(headline).toBe('図書館で雨の日のおはなし会')
    expect(text).toContain('六月の毎週土曜日')
    expect(text).toContain('予約はいらず、無料です')
    expect(all(177, 'おはなし会')).toHaveLength(2)
    expect(all(177, 'おはなし会').every((t) => t.reading === 'おはなしかい' && t.dictId === '2868953')).toBe(true)
    expect(word(177, '十一時')).toMatchObject({ reading: 'じゅういちじ', gloss: "eleven o'clock" })
    expect(word(177, '三十分')).toMatchObject({ reading: 'さんじゅっぷん', gloss: 'thirty minutes' })
    expect(word(177, '開き')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 178: junior-high 定期テスト from tomorrow; sleep and breakfast; pins', () => {
    const { headline, text } = item(178).src
    expect(headline).toBe('中学校、あすから定期テスト')
    expect(text).toContain('よく寝て、朝ごはんをしっかり食べるほうが')
    expect(word(178, '一学期')).toMatchObject({ reading: 'いちがっき' })
    expect(word(178, '一学期')?.gloss).toBeDefined()
    expect(word(178, '一年生')).toMatchObject({ reading: 'いちねんせい', dictId: '1165580', sense: 0 })
    expect(word(178, '遅く')).toMatchObject({ dictId: '1421980' })
    expect(word(178, '力')).toMatchObject({ dictId: '1554820', sense: 1 })
  })
  it('day 179: 除湿機 sales about 二倍; compressor and desiccant; 衣類乾燥; pins', () => {
    const { headline, text } = item(179).src
    expect(headline).toBe('除湿機の売り上げ、伸びる')
    expect(text).toContain('去年の同じころのおよそ二倍')
    expect(text).toContain('コンプレッサー式')
    expect(text).toContain('デシカント式')
    expect(text).toContain('「衣類乾燥」の機能')
    expect(all(179, '除湿機')).toHaveLength(3)
    expect(all(179, '除湿機').every((t) => t.reading === 'じょしつき' && t.dictId === '1711250')).toBe(true)
    expect(word(179, '家電量販店')).toMatchObject({ reading: 'かでんりょうはんてん', dictId: '2828845' })
    expect(word(179, '電気代')).toMatchObject({ reading: 'でんきだい', dictId: '1443100' })
    expect(word(179, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(179, 'デシカント')?.gloss).toBeDefined()
    expect(word(179, '伸び')).toMatchObject({ dictId: '1358870', sense: 5 })
    expect(word(179, '向い')).toMatchObject({ dictId: '1277080', sense: 3 })
  })
  it('day 180: 梅雨入り likely tomorrow, about a week early; pins', () => {
    const { headline } = item(180).src
    expect(headline).toBe('週末、梅雨入りか')
    expect(word(180, '降り')).toMatchObject({ reading: 'ふり', dictId: '1282790' })
    expect(word(180, '一週間')).toMatchObject({ reading: 'いっしゅうかん', dictId: '1163270' })
    expect(word(180, '早い')).toMatchObject({ dictId: '1404975', sense: 1 })
  })
  it('day 181: 関東甲信 declared, 九日 early; slippery stairs and manhole covers; pins', () => {
    const { headline, text } = item(181).src
    expect(headline).toBe('関東甲信、梅雨入り')
    expect(text).toContain('平年より九日早い梅雨入りです')
    expect(text).toContain('マンホールのふた')
    expect(word(181, '九日')).toMatchObject({ reading: 'ここのか', gloss: 'nine days' })
    expect(all(181, '雨').every((t) => t.reading === 'あめ')).toBe(true)
    expect(word(181, '一日中')).toMatchObject({ reading: 'いちにちじゅう' })
  })
  it('day 182: cinema at the mall by the bus terminal busy; planetarium afternoon tickets gone; pins', () => {
    const { headline, text } = item(182).src
    expect(headline).toBe('雨の日曜、映画館にぎわう')
    expect(text).toContain('バスターミナルの近くのショッピングモールにある映画館')
    expect(text).toContain('市のプラネタリウムでも、午後のチケットが昼前に売り切れた')
    expect(all(182, '映画館')).toHaveLength(3)
    expect(all(182, '映画館').every((t) => t.reading === 'えいがかん' && t.dictId === '1173750')).toBe(true)
    expect(word(182, '家族連れ')).toMatchObject({ reading: 'かぞくづれ' })
    expect(word(182, '回')?.gloss).toBeDefined()
  })
})
