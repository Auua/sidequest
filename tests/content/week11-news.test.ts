// The week 11 news items (content/news/day71.yaml … day77.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): the holiday on Thu 11 Feb (many take Fri off: four days), pollen heavy from this week
// (peak end Feb – mid-March, about twice last year), the デパート's Valentine's fair in its last week, the holiday at
// 中央公園 (red plums at their best), a cold return on Sat 13 Feb (dry and clear), local strawberries at the 商店街's
// Saturday 朝市 from 九時, and Valentine's Day (red plums at their best, a little warmer than Saturday).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [71, 72, 73, 74, 75, 76, 77]
const DATES: Record<number, [string, string, string]> = {
  71: ['2027-02-08', '月曜日', '七十一日目'],
  72: ['2027-02-09', '火曜日', '七十二日目'],
  73: ['2027-02-10', '水曜日', '七十三日目'],
  74: ['2027-02-11', '木曜日', '七十四日目'],
  75: ['2027-02-12', '金曜日', '七十五日目'],
  76: ['2027-02-13', '土曜日', '七十六日目'],
  77: ['2027-02-14', '日曜日', '七十七日目'],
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

describe.skipIf(!hasData)('week 11 news', () => {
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
  it('day 71: Thu 二月十一日 a holiday, Friday off makes four days to Sunday; 十一日, 四日間 よっかかん, merges', () => {
    const { text } = item(71).src
    expect(text).toContain('二月十一日は建国記念の日で、祝日です')
    expect(text).toContain('金曜日に休みを取って、日曜日まで四日間休む人も多い')
    expect(text).toContain('一割ぐらい多く')
    expect(text).toContain('木曜日の朝から混む見込み')
    expect(word(71, '十一日')).toMatchObject({ reading: 'じゅういちにち', dictId: '2723090', sense: 0 })
    expect(word(71, '四日間')).toMatchObject({ reading: 'よっかかん', gloss: 'four days' })
    expect(word(71, 'スキー場')).toMatchObject({ reading: 'すきーじょう', dictId: '1067860' })
    expect(word(71, '一割')).toMatchObject({ reading: 'いちわり', dictId: '1161440' })
    expect(word(71, '高速道路')?.dictId).toBe('1283720')
    expect(word(71, '指定席')?.dictId).toBe('1309930')
    expect(word(71, '休み')).toMatchObject({ dictId: '1227500', sense: 1 })
    expect(word(71, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 72: first 「多い」 day yesterday, heavy from late this week, peak end Feb – mid-March, about twice last year', () => {
    const { text } = item(72).src
    expect(text).toContain('今週の後半から、花粉がたくさん飛ぶ日が続きそう')
    expect(text).toContain('二月の終わりから三月の中ごろ')
    expect(text).toContain('去年の約二倍')
    expect(words(72).filter((t) => t.surface === '日').every((t) => t.reading === 'ひ')).toBe(true)
    expect(word(72, '本格的')).toMatchObject({ reading: 'ほんかくてき', dictId: '1522330', sense: 1 })
    expect(word(72, 'シーズン')).toMatchObject({ dictId: '1059300', sense: 3 })
    expect(word(72, '一番')).toMatchObject({ dictId: '1165970', sense: 1 })
    expect(word(72, '終わり')?.dictId).toBe('1589590')
    expect(word(72, 'よう')?.gloss).toContain('so that')
  })
  it('day 73: four days to Valentine\'s, the デパート\'s 八階 fair in its last week, until the 十四日; pins', () => {
    const { text } = item(73).src
    expect(text).toContain('あと四日')
    expect(text).toContain('駅前のデパートでは、八階のバレンタインフェアが最後の週')
    expect(text).toContain('フェアは十四日の日曜日まで')
    expect(word(73, '四日')).toMatchObject({ reading: 'よっか' })
    expect(word(73, '十四日')).toMatchObject({ reading: 'じゅうよっか' })
    expect(word(73, '午前中')).toMatchObject({ reading: 'ごぜんちゅう', dictId: '1269070' })
    expect(word(73, 'あと')).toMatchObject({ dictId: '1269320', sense: 3 })
    expect(word(73, 'あげる')).toMatchObject({ dictId: '1352320', sense: 4 })
    expect(word(73, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 74: the holiday at 中央公園, families at the 梅まつり, red plums just at their best; 大勢 おおぜい, かく 描く', () => {
    const { text } = item(74).src
    expect(text).toContain('建国記念の日で、祝日です')
    expect(text).toContain('赤い梅も、ちょうど見ごろになりました')
    expect(word(74, '大勢')).toMatchObject({ reading: 'おおぜい' })
    expect(word(74, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
    expect(word(74, '家族連れ')).toMatchObject({ reading: 'かぞくづれ', dictId: '1192190' })
    expect(word(74, 'かく')?.dictId).toBe('1583460')
    expect(word(74, 'かい')?.dictId).toBe('1583460')
  })
  it('day 75: cold again on Saturday, about マイナス三度 in the morning, clear all day with no rain or snow', () => {
    const { headline, text } = item(75).src
    expect(headline).toContain('寒の戻り')
    expect(text).toContain('マイナス三度ぐらい')
    expect(text).toContain('一日中よく晴れて、雨や雪の心配はありません')
    expect(text).toContain('日曜日は、少し寒さがやわらぎそう')
    expect(word(75, '寒の戻り')).toMatchObject({ reading: 'かんのもどり', dictId: '2841641' })
    expect(word(75, 'このところ')?.dictId).toBe('1725320')
    expect(word(75, '一日中')).toMatchObject({ reading: 'いちにちじゅう' })
    expect(word(75, '寒さ')).toMatchObject({ reading: 'さむさ', dictId: '1210390' })
  })
  it('day 76: local strawberries at the 商店街\'s Saturday 朝市 from 午前九時; 九時 くじ, 十分 じゅうぶん, とれる "harvested"', () => {
    const { text } = item(76).src
    expect(text).toContain('駅前の商店街の土曜日の朝市でも、きょうは午前九時から、地元のいちごが並びます')
    expect(word(76, '九時')).toMatchObject({ reading: 'くじ' })
    expect(words(76).filter((t) => t.surface === '十分').every((t) => t.reading === 'じゅうぶん')).toBe(true)
    expect(word(76, '甘さ')).toMatchObject({ reading: 'あまさ', gloss: 'sweetness' })
    expect(word(76, '商店街')).toMatchObject({ reading: 'しょうてんがい', dictId: '1347190' })
    expect(word(76, 'とれる')).toMatchObject({ dictId: '1326990', sense: 2 })
    expect(word(76, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 77: Valentine\'s Day on a Sunday, 友チョコ, red plums at their best, warmer than yesterday; pins', () => {
    const { text } = item(77).src
    expect(text).toContain('友だち同士で「友チョコ」を交換する')
    expect(text).toContain('中央公園では、赤い梅が見ごろ')
    expect(text).toContain('きのうより少し暖かく')
    expect(word(77, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 0 })
    expect(word(77, '渡す')).toMatchObject({ dictId: '1444610', sense: 2 })
    expect(word(77, '迎え')).toMatchObject({ dictId: '1253190', sense: 3 })
  })
})
