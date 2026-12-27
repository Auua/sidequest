// The week 22 news items (content/news/day148.yaml … day154.yaml) and day files, compiled with the real dictionary.
// Golden Week begins: expressway jams expected (下り on the morning of 1 May, 上り on the evening of 5 May), about
// 二百 鯉のぼり over the river until 五月五日, あすは昭和の日 (中央公園 events 十時–三時; the 市役所 closed, open Fri),
// 昭和の日 fine and warm (二十三度, parks busy), the 帰省ラッシュ from tonight (peak tomorrow morning), the 新幹線's
// 下り full on Sat 1 May (自由席 up to 百二十パーセント, standing in the aisles; 上り peak 5 May afternoon), and a fine
// Sunday nationwide (strong sun, up to 二十八度 inland; hat and water).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [148, 149, 150, 151, 152, 153, 154]
const DATES: Record<number, [string, string, string]> = {
  148: ['2027-04-26', '月曜日', '百四十八日目'],
  149: ['2027-04-27', '火曜日', '百四十九日目'],
  150: ['2027-04-28', '水曜日', '百五十日目'],
  151: ['2027-04-29', '木曜日', '百五十一日目'],
  152: ['2027-04-30', '金曜日', '百五十二日目'],
  153: ['2027-05-01', '土曜日', '百五十三日目'],
  154: ['2027-05-02', '日曜日', '百五十四日目'],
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

describe.skipIf(!hasData)('week 22 news', () => {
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
  it('story rulings: 昭和の日 on Thu, Fri a working day, the rush from Fri night, 新幹線 full on Sat, fine weather', () => {
    expect(item(150).src.text).toContain('あす四月二十九日は昭和の日で、祝日です')
    expect(item(150).src.text).toContain('窓口は金曜日に開きます')
    expect(item(151).src.text).toContain('あすの金曜日は平日ですが、土曜日からは、また五連休が始まります')
    expect(item(152).src.text).toContain('帰省ラッシュが、今夜から始まります')
    expect(item(152).src.text).toContain('あすの朝にピークになる見込みです')
    expect(item(153).src.text).toContain('自由席の乗車率は、多いもので百二十パーセントになりました')
    expect(item(153).src.text).toContain('通路やデッキに立って乗る人も多く見られました')
    expect(item(154).src.text).toContain('全国の広い範囲で晴れています')
  })
  it('day 148: the expressway jam forecast; 下り on 一日, 上り on 五日; rest at service areas; pins', () => {
    const { headline, text } = item(148).src
    expect(headline).toBe('ゴールデンウィークの高速道路、渋滞の予想')
    expect(text).toContain('下りは五月一日の朝、上りは五日の夕方に、渋滞がいちばん長くなる見込みです')
    expect(all(148, '高速道路')).toHaveLength(3)
    expect(all(148, '高速道路').every((t) => t.reading === 'こうそくどうろ' && t.dictId === '1283720')).toBe(true)
    expect(word(148, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(148, '五日')).toMatchObject({ reading: 'いつか', dictId: '1268570', sense: 0 })
    expect(word(148, 'サービスエリア')?.dictId).toBe('1055020')
    expect(word(148, '下り')).toMatchObject({ dictId: '1184370', sense: 2 })
    expect(word(148, '上り')).toMatchObject({ dictId: '1352510', sense: 2 })
    expect(word(148, '早く')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(word(148, '休む')).toMatchObject({ dictId: '1227560', sense: 1 })
    expect(word(148, 'すすめ')).toMatchObject({ dictId: '1595680', sense: 0 })
  })
  it('day 149: about 二百 鯉のぼり over the river, put up by a local group, until 五月五日; pins', () => {
    const { headline, text } = item(149).src
    expect(headline).toBe('鯉のぼり、川の上を泳ぐ')
    expect(text).toContain('およそ二百の鯉のぼりが飾られて')
    expect(text).toContain('こどもの日の五月五日まで見ることができます')
    expect(all(149, '鯉のぼり')).toHaveLength(5)
    expect(word(149, '五日')).toMatchObject({ reading: 'いつか', dictId: '1268570', sense: 0 })
    expect(word(149, '渡し')).toMatchObject({ dictId: '1444610', sense: 1 })
    expect(all(149, 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 150: あすは昭和の日; 中央公園 十時–三時; the 市役所 closed, open on Friday; pins', () => {
    const { headline, text } = item(150).src
    expect(headline).toBe('あすは昭和の日、中央公園で子ども向けの催しも')
    expect(text).toContain('あすの午前十時から午後三時まで')
    expect(word(150, '二十九日')).toMatchObject({ reading: 'にじゅうくにち', dictId: '2738470', sense: 0 })
    expect(word(150, 'とれ')).toMatchObject({ dictId: '1326990', sense: 2 })
    expect(word(150, '開き')).toMatchObject({ dictId: '1202440', sense: 2 })
  })
  it('day 151: 昭和の日 fine and warm (二十三度); parks busy; 中央公園\'s 新緑; pins', () => {
    const { headline, text } = item(151).src
    expect(headline).toBe('昭和の日、行楽日和に')
    expect(text).toContain('気温も二十三度まで上がりました')
    expect(word(151, '家族連れ')).toMatchObject({ reading: 'かぞくづれ', dictId: '1192190' })
    expect(word(151, '度')).toMatchObject({ dictId: '1445160', sense: 0 })
    expect(word(151, '新緑')?.dictId).toBe('1362460')
  })
  it('day 152: the 帰省ラッシュ from tonight; airports busy; leave time without a reserved seat; pins', () => {
    const { headline, text } = item(152).src
    expect(headline).toBe('帰省ラッシュ、今夜から始まる')
    expect(text).toContain('指定席がない人は、時間に余裕を持って駅に来てください')
    expect(word(152, '旅行先')).toMatchObject({ reading: 'りょこうさき', dictId: '1839220' })
    expect(word(152, '午前中')).toMatchObject({ reading: 'ごぜんちゅう', dictId: '1269070' })
    expect(word(152, '指定席')).toMatchObject({ reading: 'していせき', dictId: '1309930' })
    expect(word(152, '前')).toMatchObject({ dictId: '1392580', sense: 1 })
    expect(all(152, '下り').every((t) => t.dictId === '1184370' && t.sense === 2)).toBe(true)
  })
  it('day 153: the 下り full on the first day; 自由席 up to 百二十パーセント; 上り peak 五日; pins', () => {
    const { headline, text } = item(153).src
    expect(headline).toBe('新幹線の下り、自由席の乗車率は百二十パーセントに')
    expect(text).toContain('上りの混雑のピークは、五日の午後になる見込みです')
    expect(all(153, '自由席')).toHaveLength(3)
    expect(all(153, '自由席').every((t) => t.reading === 'じゆうせき' && t.dictId === '1318790')).toBe(true)
    expect(all(153, '乗車率')).toHaveLength(2)
    expect(all(153, '乗車率').every((t) => t.reading === 'じょうしゃりつ' && t.gloss !== undefined)).toBe(true)
    expect(word(153, '指定席')).toMatchObject({ reading: 'していせき', dictId: '1309930' })
    expect(word(153, '五日')).toMatchObject({ reading: 'いつか', dictId: '1268570', sense: 0 })
    expect(word(153, '上り')).toMatchObject({ dictId: '1352510', sense: 2 })
  })
  it('day 154: fine nationwide; strong May sun; up to 二十八度 inland; hat and water; pins', () => {
    const { headline, text } = item(154).src
    expect(headline).toBe('各地で晴れ、強い日差しに注意')
    expect(text).toContain('帽子をかぶって、こまめに水を飲みましょう')
    expect(word(154, '一年')).toMatchObject({ reading: 'いちねん', dictId: '1576280' })
    expect(word(154, '中')).toMatchObject({ dictId: '1423310', sense: 1 })
    expect(word(154, '近く')).toMatchObject({ dictId: '1242160', sense: 1 })
  })
})
