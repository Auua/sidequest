// The week 7 news items (content/news/day43.yaml … day49.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): the 成人式 at the 市民会館 on 成人の日 (good news), exam season, the flu peak, snow forecast
// for the first exam day (Sat 16 Jan), どんど焼き at 駅の近くの神社 (good news, fire at 夕方四時), the exams in the snow,
// and the 市's disaster drill in 中央公園 on Sun 17 Jan from 九時 (day49-drill).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [43, 44, 45, 46, 47, 48, 49]
const DATES: Record<number, [string, string, string]> = {
  43: ['2027-01-11', '月曜日', '四十三日目'],
  44: ['2027-01-12', '火曜日', '四十四日目'],
  45: ['2027-01-13', '水曜日', '四十五日目'],
  46: ['2027-01-14', '木曜日', '四十六日目'],
  47: ['2027-01-15', '金曜日', '四十七日目'],
  48: ['2027-01-16', '土曜日', '四十八日目'],
  49: ['2027-01-17', '日曜日', '四十九日目'],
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

describe.skipIf(!hasData)('week 7 news', () => {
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
  it('day 43: the 成人式 at the 市民会館 (day 41 news), about 千二百人; 二十歳 はたち; 会え is 会う', () => {
    expect(item(43).src.text).toContain('市民会館では、午前十時から市の成人式')
    expect(item(43).src.text).toContain('約千二百人が出席しました')
    expect(word(43, '二十歳')).toMatchObject({ reading: 'はたち', dictId: '1600790' })
    expect(word(43, '市民会館')?.dictId).toBe('1308710')
    expect(word(43, '成人式')?.dictId).toBe('1764080')
    expect(word(43, '会え')).toMatchObject({ base: '会う', reading: 'あえ' })
  })
  it('day 44: exams from this Saturday; 入学試験, 自習室 merged; 絵馬 at 駅の近くの神社; 出す "show"', () => {
    expect(item(44).src.text).toContain('今週の土曜日から、大学の入学試験が始まります')
    expect(item(44).src.text).toContain('駅の近くの神社には')
    expect(word(44, '入学試験')).toMatchObject({ reading: 'にゅうがくしけん', dictId: '1465900' })
    expect(word(44, '自習室')?.dictId).toBe('1936940')
    expect(word(44, '絵馬')?.dictId).toBe('1577420')
    expect(word(44, '出し')).toMatchObject({ dictId: '1338180', sense: 1 })
  })
  it('day 45: the flu peak this week; 学級閉鎖 merged; 見込み "forecast", 出る "come out", hearsay そう', () => {
    expect(item(45).src.text).toContain('今週が流行のピークになる見込み')
    expect(word(45, '学級閉鎖')).toMatchObject({ reading: 'がっきゅうへいさ', dictId: '1931970' })
    expect(word(45, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(45, '出')).toMatchObject({ base: '出る', dictId: '1338240', sense: 4 })
    expect(word(45, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 46: snow from Friday night into Saturday (the first exam day); 一日目, 遅延証明書 merged', () => {
    expect(item(46).src.text).toContain('あしたの夜から土曜日にかけて')
    expect(word(46, '一日目')).toMatchObject({ reading: 'いちにちめ', dictId: '2843430' })
    expect(word(46, '遅延証明書')).toMatchObject({ reading: 'ちえんしょうめいしょ', dictId: '2135020' })
    expect(word(46, '入学試験')?.dictId).toBe('1465900')
  })
  it('day 47: どんど焼き at 駅の近くの神社 today (15 Jan), fire at 夕方四時 よじ; お餅 merged; 過ごせる is 過ごす', () => {
    const { headline, text } = item(47).src
    expect(headline).toContain('駅の近くの神社でどんど焼き')
    expect(text).toContain('火をつけるのは、夕方四時です')
    expect(word(47, 'どんど焼き')).toMatchObject({ reading: 'どんどやき', dictId: '2245630' })
    expect(word(47, '四時')?.reading).toBe('よじ')
    expect(word(47, 'お餅')?.dictId).toBe('1002700')
    expect(word(47, '過ごせる')).toMatchObject({ base: '過ごす', dictId: '1196000' })
    expect(word(47, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 48: four centimetres of snow, the exams start as planned, some venues thirty minutes later; ため "because", 送る "escort"', () => {
    expect(item(48).src.text).toContain('四センチの雪が積もりましたが')
    expect(item(48).src.text).toContain('試験の開始を三十分遅らせました')
    expect(word(48, 'ため')).toMatchObject({ dictId: '1157080', sense: 2 })
    expect(word(48, '送っ')).toMatchObject({ dictId: '1402730', sense: 1 })
  })
  it('day 49: the drill in 中央公園 from 九時 (day49-drill); 十七日, 一一九番, 消火器, 担当者, 非常持ち出し袋 merged', () => {
    expect(item(49).src.text).toContain('午前九時から、中央公園で市の防災訓練')
    expect(word(49, '十七日')).toMatchObject({ reading: 'じゅうしちにち', dictId: '2737800', sense: 0 })
    expect(word(49, '一一九番')).toMatchObject({ reading: 'いちいちきゅうばん', dictId: '1602160' })
    expect(word(49, '消火器')?.dictId).toBe('1350170')
    expect(word(49, '担当者')?.dictId).toBe('1418180')
    expect(word(49, '非常持ち出し袋')).toMatchObject({ reading: 'ひじょうもちだしぶくろ', dictId: '2139820' })
  })
})
