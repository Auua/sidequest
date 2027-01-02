// The week 12 news items (content/news/day78.yaml … day84.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): 確定申告 from 16 Feb to 15 Mar (medical costs over 十万円 may get tax back; keep
// receipts), exam results (a private 中学校 near the station), 春一番 on Wed 17 Feb (south wind from the morning),
// the 税務署 near 市役所 crowded (come early, bring receipts), 市役所's 四月一日 transfers, the 市民マラソン on
// Sat 20 Feb (八千人, 中央公園 at 九時, roads closed 八時半 – 午後一時), and the 梅まつり's last day with early peaches.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [78, 79, 80, 81, 82, 83, 84]
const DATES: Record<number, [string, string, string]> = {
  78: ['2027-02-15', '月曜日', '七十八日目'],
  79: ['2027-02-16', '火曜日', '七十九日目'],
  80: ['2027-02-17', '水曜日', '八十日目'],
  81: ['2027-02-18', '木曜日', '八十一日目'],
  82: ['2027-02-19', '金曜日', '八十二日目'],
  83: ['2027-02-20', '土曜日', '八十三日目'],
  84: ['2027-02-21', '日曜日', '八十四日目'],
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

describe.skipIf(!hasData)('week 12 news', () => {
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
  it('day 78: 確定申告 filing 二月十六日 – 三月十五日, medical costs over 十万円 may get tax back, keep receipts; pins', () => {
    const { headline, text } = item(78).src
    expect(headline).toBe('確定申告、あしたから受付')
    expect(text).toContain('二月十六日から三月十五日まで')
    expect(text).toContain('一年間で十万円を超えた人は、申告すると、税金の一部が戻ってくることがあります')
    expect(text).toContain('領収書は捨てないで、取っておいてください')
    expect(word(78, '確定申告')).toMatchObject({ reading: 'かくていしんこく', dictId: '1819560' })
    expect(word(78, '一年間')).toMatchObject({ reading: 'いちねんかん', dictId: '1165570' })
    expect(word(78, '十六日')).toMatchObject({ reading: 'じゅうろくにち', dictId: '2737790', sense: 0 })
    expect(word(78, '十五日')).toMatchObject({ reading: 'じゅうごにち', dictId: '2275300', sense: 0 })
    expect(word(78, '領収書')).toMatchObject({ reading: 'りょうしゅうしょ', dictId: '1554760' })
    expect(word(78, '取っておい')?.dictId).toBe('2122420')
  })
  it('day 79: entrance-exam results in the 市, yesterday at a private 中学校 near the station; a boy who passed', () => {
    const { text } = item(79).src
    expect(text).toContain('入学試験の合格発表が続いています')
    expect(text).toContain('きのうは、駅の近くの私立中学校で合格発表がありました')
    expect(text).toContain('四月から頑張ります')
    expect(word(79, '掲示板')).toMatchObject({ reading: 'けいじばん' })
    expect(word(79, '私立')).toMatchObject({ reading: 'しりつ' })
  })
  it('day 80: 春一番 today, strong south wind from the morning, warm like April; laundry and plant pots; pins', () => {
    const { headline, text } = item(80).src
    expect(headline).toContain('春一番')
    expect(text).toContain('きょうは朝から南の強い風が吹いて、春一番になる見込み')
    expect(text).toContain('四月ごろのように暖かく')
    expect(text).toContain('洗濯物や植木鉢が飛ばされることがある')
    expect(text).toContain('帽子やマフラー')
    expect(word(80, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(80, '身につけ')).toMatchObject({ reading: 'みにつけ', dictId: '1980660', sense: 1 })
    expect(word(80, '気をつけ')?.dictId).toBe('1591990')
    expect(word(80, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 81: the 税務署 near 市役所 crowded on day two, over an hour at midday, early morning quieter, bring receipts', () => {
    const { text } = item(81).src
    expect(text).toContain('二日目のきのう、市役所の近くの税務署の相談窓口は、朝から大勢の人で混んでいました')
    expect(text).toContain('一時間以上待つ人')
    expect(text).toContain('朝の早い時間は比較的すいているそう')
    expect(text).toContain('領収書を忘れずに持っていきましょう')
    expect(word(81, '二日目')).toMatchObject({ reading: 'ふつかめ', gloss: 'the second day' })
    expect(word(81, '大勢')).toMatchObject({ reading: 'おおぜい', dictId: '1414220' })
    expect(word(81, '相談窓口')).toMatchObject({ reading: 'そうだんまどぐち', dictId: '2401370' })
    expect(word(81, '医療費')).toMatchObject({ reading: 'いりょうひ', dictId: '1930280' })
    expect(word(81, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
    expect(words(81).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 82: 市役所\'s 四月一日 transfers (about 五百人), ten more childcare-counter staff; companies to next week', () => {
    const { text } = item(82).src
    expect(text).toContain('市役所はきのう、四月一日の人事異動を発表しました')
    expect(text).toContain('約五百人で、去年とほぼ同じ')
    expect(text).toContain('職員を十人増やします')
    expect(text).toContain('きょうから来週にかけて発表が続く見込み')
    expect(word(82, '人事異動')).toMatchObject({ reading: 'じんじいどう', dictId: '1367890' })
    expect(word(82, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
  })
  it('day 83: 市民マラソン today, start 中央公園 午前九時, about 八千人, roads closed 八時半 – 午後一時; 九時 くじ', () => {
    const { headline, text } = item(83).src
    expect(headline).toContain('八千人')
    expect(text).toContain('午前九時に中央公園をスタートして、約八千人')
    expect(text).toContain('午前八時半から午後一時まで、駅前の大通りなどで車が通れなくなります')
    expect(word(83, '九時')).toMatchObject({ reading: 'くじ' })
    expect(word(83, '通れ')).toMatchObject({ dictId: '1433030', sense: 0 })
  })
  it('day 84: the 梅まつり\'s last day (九時 – 四時), early peaches blooming on the south side, 見ごろ early March', () => {
    const { text } = item(84).src
    expect(text).toContain('梅まつりは、きょうが最後の日')
    expect(text).toContain('午前九時から午後四時まで')
    expect(text).toContain('公園の南側では、早く咲く種類の桃が咲き始めました')
    expect(text).toContain('三月の初めごろに見ごろ')
    expect(word(84, '九時')).toMatchObject({ reading: 'くじ' })
    expect(word(84, '四時')).toMatchObject({ reading: 'よじ' })
    expect(word(84, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
  })
})
