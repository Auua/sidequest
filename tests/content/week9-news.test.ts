// The week 9 news items (content/news/day57.yaml … day63.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): private high-school entrance exams, crowded city hall counters (day58-city-hall),
// the flu calming down, plum blossoms opening in 中央公園, 恵方巻 orders (節分 Wed 3 Feb, 恵方 北北西),
// record foreign tourists in the prefecture (day62-tourist), and 中央公園's 梅まつり from Sat 30 Jan (day63-ume).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [57, 58, 59, 60, 61, 62, 63]
const DATES: Record<number, [string, string, string]> = {
  57: ['2027-01-25', '月曜日', '五十七日目'],
  58: ['2027-01-26', '火曜日', '五十八日目'],
  59: ['2027-01-27', '水曜日', '五十九日目'],
  60: ['2027-01-28', '木曜日', '六十日目'],
  61: ['2027-01-29', '金曜日', '六十一日目'],
  62: ['2027-01-30', '土曜日', '六十二日目'],
  63: ['2027-01-31', '日曜日', '六十三日目'],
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

describe.skipIf(!hasData)('week 9 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('day 57: private high-school exams today, until tomorrow; 一日目 merged; いよいよ "at last"', () => {
    const { headline, text } = item(57).src
    expect(headline).toContain('本番')
    expect(text).toContain('市内の私立高校で、入学試験が始まりました')
    expect(text).toContain('試験は、あしたまで行われます')
    expect(word(57, '一日目')).toMatchObject({ reading: 'いちにちめ', dictId: '2843430' })
    expect(word(57, 'いよいよ')).toMatchObject({ dictId: '1587670', sense: 1 })
  })
  it('day 58: city hall counters crowded, 番号札, Tue–Thu afternoons quieter, 八時半–五時十五分 (day58-city-hall)', () => {
    const { text } = item(58).src
    expect(text).toContain('火曜日から木曜日の午後は、比較的すいています')
    expect(text).toContain('平日の午前八時半から午後五時十五分まで')
    expect(word(58, '住民票')).toMatchObject({ reading: 'じゅうみんひょう', dictId: '1334240' })
    expect(word(58, '番号札')).toMatchObject({ reading: 'ばんごうふだ', dictId: '1732520' })
    expect(word(58, '明け')).toMatchObject({ dictId: '1202450', sense: 7 })
    expect(word(58, 'ため')).toMatchObject({ dictId: '1157080', sense: 2 })
  })
  it('day 59: flu half of the peak two weeks ago, no class closures; 流行 "epidemic", うがい merged, いる not 要る', () => {
    expect(item(59).src.text).toContain('ピークだった二週間前の半分ぐらい')
    expect(word(59, '流行')).toMatchObject({ dictId: '1585110', sense: 1 })
    expect(word(59, '前')).toMatchObject({ dictId: '1392580', sense: 1 })
    expect(word(59, 'ただ')).toMatchObject({ dictId: '1538900', sense: 4 })
    expect(word(59, 'うがい')?.dictId).toBe('1577660')
    expect(words(59).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 60: plums opening in 中央公園 (about 二百本), best mid-February, 梅まつり from this Saturday; 本 counter, 見ごろ merged', () => {
    const { text } = item(60).src
    expect(text).toContain('約二百本')
    expect(text).toContain('今週の土曜日から、梅まつりが開かれます')
    expect(word(60, '本')).toMatchObject({ dictId: '1522150', sense: 4 })
    expect(word(60, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
    expect(word(60, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
    expect(word(60, '約')?.dictId).toBe('1538100')
  })
  it('day 61: 節分 Wed 3 Feb, 恵方 北北西, orders until next Monday; 三日 みっか, 一本 いっぽん, 北北西 ほくほくせい', () => {
    const { text } = item(61).src
    expect(text).toContain('来週の水曜日、二月三日は節分です')
    expect(text).toContain('今年の恵方は、北北西です')
    expect(text).toContain('予約は来週の月曜日までです')
    expect(word(61, '三日')).toMatchObject({ reading: 'みっか', dictId: '1301330' })
    expect(word(61, '一本')?.reading).toBe('いっぽん')
    expect(word(61, '北北西')).toMatchObject({ reading: 'ほくほくせい', dictId: '1603440' })
    expect(word(61, '恵方巻')).toMatchObject({ reading: 'えほうまき', dictId: '2535940' })
    expect(word(61, '受付中')).toMatchObject({ reading: 'うけつけちゅう', dictId: '2138360' })
  })
  it('day 62: record foreign tourists in the prefecture (約九十万人, 三割 up), the station\'s tourist information office', () => {
    const { text } = item(62).src
    expect(text).toContain('約九十万人で、過去最多')
    expect(text).toContain('駅の観光案内所')
    expect(word(62, '観光案内所')).toMatchObject({ reading: 'かんこうあんないじょ', dictId: '1782610' })
    expect(word(62, '外国人')).toMatchObject({ reading: 'がいこくじん', dictId: '1203650' })
    expect(word(62, '観光客')).toMatchObject({ reading: 'かんこうきゃく', dictId: '1214870' })
    expect(word(62, '割')).toMatchObject({ dictId: '1606800', sense: 1 })
    expect(word(62, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
    expect(word(62, 'よう')).toMatchObject({ dictId: '1605840', sense: 3 })
    expect(words(62).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 63: 梅まつり since yesterday, white plums at their best, amazake, until 二月二十一日, 九時–四時 (day63-ume)', () => {
    const { text } = item(63).src
    expect(text).toContain('きのうから梅まつりが始まりました')
    expect(text).toContain('温かい甘酒が配られたり')
    expect(text).toContain('まつりは二月二十一日までで、時間は午前九時から午後四時まで')
    expect(word(63, '二十一日')).toMatchObject({ reading: 'にじゅういちにち', dictId: '2737910', sense: 0 })
    expect(word(63, '家族連れ')).toMatchObject({ reading: 'かぞくづれ', dictId: '1192190' })
    expect(word(63, '見ごろ')?.dictId).toBe('1259590')
  })
})
