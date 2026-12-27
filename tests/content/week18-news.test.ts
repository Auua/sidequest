// The week 18 news items (content/news/day120.yaml … day126.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): new station signs in use from 四月一日, new employees join the day after tomorrow,
// the last day of the fiscal year (the 駅前 road works end today; the usual road from tomorrow morning), 入社式 and
// 満開 on Thu 1 Apr, the new school term next week (通学路; 夜桜 tonight, clear and mild), the spring storm on Sat 3 Apr
// (the rain stops late at night, wind all Sunday), and 花まつり preparations (甘茶; sunny and windy, 花吹雪).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [120, 121, 122, 123, 124, 125, 126]
const DATES: Record<number, [string, string, string]> = {
  120: ['2027-03-29', '月曜日', '百二十日目'],
  121: ['2027-03-30', '火曜日', '百二十一日目'],
  122: ['2027-03-31', '水曜日', '百二十二日目'],
  123: ['2027-04-01', '木曜日', '百二十三日目'],
  124: ['2027-04-02', '金曜日', '百二十四日目'],
  125: ['2027-04-03', '土曜日', '百二十五日目'],
  126: ['2027-04-04', '日曜日', '百二十六日目'],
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

describe.skipIf(!hasData)('week 18 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('story ruling 1: 満開 on 1 Apr, clear Friday evening, the storm on Sat 3 Apr, 花吹雪 on Sun 4 Apr; the detour ends 31 Mar', () => {
    expect(item(122).src.text).toContain('きょうで終わります')
    expect(item(123).src.text).toContain('満開になったと発表しました')
    expect(item(124).src.text).toContain('夜も晴れて暖かく')
    expect(item(125).src.headline).toContain('春の嵐')
    expect(item(125).src.text).toContain('朝から南の強い風が吹いて、激しい雨が降る見込み')
    expect(item(126).src.text).toContain('きのうの嵐が過ぎて、きょうは朝から晴れています')
    expect(item(126).src.text).toContain('花吹雪')
  })
  it('day 120: new station signs (bigger letters, other languages, colour-coded) in use from 四月一日; pins', () => {
    const { headline, text } = item(120).src
    expect(headline).toBe('新年度を前に、駅に新しい案内板')
    expect(text).toContain('英語や中国語などでも書いてあります')
    expect(text).toContain('四月一日の朝から使われます')
    expect(all(120, '案内板').every((t) => t.reading === 'あんないばん' && t.dictId === '2839354')).toBe(true)
    expect(word(120, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(120, '方')).toMatchObject({ reading: 'かた', dictId: '1516925', sense: 1 })
  })
  it('day 121: new employees join on 四月一日 (the day after tomorrow); one company rehearsed Thursday\'s 入社式; pins', () => {
    const { headline, text } = item(121).src
    expect(headline).toBe('新入社員、あさって入社')
    expect(text).toContain('あさっての四月一日は、多くの会社で新入社員が入社する日です')
    expect(text).toContain('木曜日の入社式の練習')
    expect(word(121, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(121, '入社式')).toMatchObject({ reading: 'にゅうしゃしき', dictId: '2140040' })
    expect(word(121, '人事')).toMatchObject({ dictId: '1367870', sense: 1 })
    expect(word(121, '担当者')).toMatchObject({ reading: 'たんとうしゃ', dictId: '1418180' })
  })
  it('day 122: 三月三十一日, the last day; the 駅前 water-pipe works end today; the usual road from tomorrow morning; pins', () => {
    const { headline, text } = item(122).src
    expect(headline).toBe('年度末、駅前の工事はきょうまで')
    expect(text).toContain('きょうは三月三十一日、今年度の最後の日です')
    expect(text).toContain('水道管の工事は、予定どおり、きょうで終わります')
    expect(text).toContain('あすの朝からは、車も歩く人も、いつもの道を通ることができます')
    expect(all(122, '年度末').every((t) => t.reading === 'ねんどまつ' && t.dictId === '2012740')).toBe(true)
    expect(word(122, '三十一日')).toMatchObject({ reading: 'さんじゅういちにち' })
    expect(word(122, '一日中')).toMatchObject({ reading: 'いちにちじゅう', dictId: '1165500' })
    expect(word(122, '長い間')).toMatchObject({ reading: 'ながいあいだ', dictId: '1429760' })
  })
  it('day 123: 入社式 at the 市\'s companies, the 市役所\'s ceremony; 満開 announced (over 八割 on the 標本木); pins', () => {
    const { headline, text } = item(123).src
    expect(headline).toBe('新年度、各地で入社式　桜は満開に')
    expect(text).toContain('市内の多くの会社で入社式が行われ')
    expect(text).toContain('気象台の標本木で、花の八割以上が咲いた')
    expect(all(123, '入社式').every((t) => t.reading === 'にゅうしゃしき' && t.dictId === '2140040')).toBe(true)
    expect(word(123, '標本木')?.reading).toBe('ひょうほんぼく')
    expect(word(123, 'ため')).toMatchObject({ dictId: '1157080', sense: 1 })
  })
  it('day 124: the new term next week; 通学路 safety; 夜桜 tonight; no driving after drinking; pins', () => {
    const { headline, text } = item(124).src
    expect(headline).toBe('新学期、通学路の安全に注意を')
    expect(text).toContain('来週から新学期が始まります')
    expect(text).toContain('スピードを落として運転するよう呼びかけています')
    expect(text).toContain('中央公園などで夜桜を楽しむ人が多くなりそう')
    expect(all(124, '通学路').every((t) => t.reading === 'つうがくろ' && t.dictId === '2399690')).toBe(true)
    expect(word(124, '一年生')).toMatchObject({ reading: 'いちねんせい', dictId: '1165580', sense: 0 })
    expect(word(124, '一人')).toMatchObject({ reading: 'ひとり', dictId: '1576150', sense: 3 })
    expect(all(124, '運転').every((t) => t.dictId === '1172830' && t.sense === 1)).toBe(true)
  })
  it('day 125: the spring storm (trains may stop; bring things in; petals may fall; rain stops late at night); pins', () => {
    const { headline, text } = item(125).src
    expect(headline).toBe('春の嵐、電車が止まるおそれも')
    expect(text).toContain('電車が遅れたり、止まったりするおそれがあります')
    expect(text).toContain('家の中に入れてください')
    expect(text).toContain('たくさん散ってしまうかもしれません')
    expect(text).toContain('雨は夜遅くにはやみますが、あすも一日中、風が強い見込みです')
    expect(all(125, 'おそれ').every((t) => t.dictId === '1236660' && t.sense === 1)).toBe(true)
    expect(word(125, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(125, '遅く')).toMatchObject({ dictId: '1421970', sense: 1 })
    expect(all(125, '見込み').every((t) => t.dictId === '1604480' && t.sense === 1)).toBe(true)
  })
  it('day 126: 花まつり on 四月八日 (甘茶 at the temples); sunny and windy after the storm, 花吹雪 in 中央公園; pins', () => {
    const { headline, text } = item(126).src
    expect(headline).toBe('花まつりの準備進む')
    expect(text).toContain('四月八日は、お釈迦様の誕生日を祝う「花まつり」です')
    expect(text).toContain('甘茶を配るお寺もあります')
    expect(text).toContain('風はまだ強いです')
    expect(all(126, '花まつり').every((t) => t.reading === 'はなまつり' && t.dictId === '1600970')).toBe(true)
    expect(word(126, '八日')).toMatchObject({ reading: 'ようか', dictId: '1476920', sense: 0 })
    expect(word(126, '誕生日')).toMatchObject({ reading: 'たんじょうび', dictId: '1419110' })
    expect(word(126, '甘茶')).toMatchObject({ dictId: '1790080', sense: 1 })
    expect(word(126, 'たび')?.dictId).toBe('1445150')
    expect(word(126, '舞っ')).toMatchObject({ dictId: '1499100', sense: 1 })
  })
})
