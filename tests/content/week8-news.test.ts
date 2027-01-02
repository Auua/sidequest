// The week 8 news items (content/news/day50.yaml … day56.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市) for days 50–53: petrol prices, dry air and fires, 大寒 (マイナス五度, this winter's coldest),
// falls on icy roads (day53-sato-slip: wrists); then the fictional 雪野 (plan ruling 2, 特急 about two hours away):
// 雪野スキー場 with plenty of snow (good news; bus ten minutes from 雪野温泉), more winter tourists at 雪野温泉 (good news),
// and preparations for 雪野温泉's snow festival on 6–7 Feb.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [50, 51, 52, 53, 54, 55, 56]
const DATES: Record<number, [string, string, string]> = {
  50: ['2027-01-18', '月曜日', '五十日目'],
  51: ['2027-01-19', '火曜日', '五十一日目'],
  52: ['2027-01-20', '水曜日', '五十二日目'],
  53: ['2027-01-21', '木曜日', '五十三日目'],
  54: ['2027-01-22', '金曜日', '五十四日目'],
  55: ['2027-01-23', '土曜日', '五十五日目'],
  56: ['2027-01-24', '日曜日', '五十六日目'],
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

describe.skipIf(!hasData)('week 8 news', () => {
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
  it('day 50: petrol 百八十円 a litre, five yen up; 車 くるま; 高い "expensive"; hearsay そう', () => {
    expect(item(50).src.text).toContain('一リットル百八十円で、先月より五円高く')
    expect(word(50, '車')).toMatchObject({ reading: 'くるま', dictId: '1323080' })
    expect(word(50, '高い')).toMatchObject({ dictId: '1283190', sense: 1 })
    expect(word(50, '高く')).toMatchObject({ dictId: '1283190', sense: 1 })
    expect(word(50, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 51: dry air since the weekend snow, 乾燥注意報, five fires this month; 洗濯物 せんたくもの; 消し忘れる; 火の元', () => {
    const { headline, text } = item(51).src
    expect(headline).toContain('火事に注意')
    expect(text).toContain('乾燥注意報を出しています')
    expect(text).toContain('ストーブを消し忘れたり')
    expect(word(51, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(51, '火の元')?.dictId).toBe('1193660')
    expect(word(51, 'あと')).toMatchObject({ dictId: '1269320', sense: 1 })
    expect(word(51, '出し')).toMatchObject({ dictId: '1338180', sense: 3 })
    expect(word(51, '前')).toMatchObject({ dictId: '1392580', sense: 1 })
  })
  it('day 52: 大寒 (20 Jan), マイナス五度 this winter\'s coldest; 一番 "most", 寒さ merged; 吐く "breathe out"', () => {
    expect(item(52).src.headline).toContain('大寒')
    expect(item(52).src.text).toContain('最低気温はマイナス五度で、この冬一番の寒さ')
    expect(word(52, '大寒')).toMatchObject({ reading: 'だいかん', dictId: '1786720' })
    expect(word(52, '一番')).toMatchObject({ reading: 'いちばん', dictId: '1165970', sense: 1 })
    expect(word(52, '寒さ')).toMatchObject({ reading: 'さむさ', dictId: '1210390' })
    expect(word(52, '吐き')).toMatchObject({ reading: 'はき', dictId: '2646460', sense: 1 })
    expect(word(52, '向かう')).toMatchObject({ dictId: '1604800', sense: 1 })
  })
  it('day 53: falls on icy roads, fifteen hurt this week, wrists (day53-sato-slip); いる not 要る; 手をつく; 早い "early"', () => {
    const { headline, text } = item(53).src
    expect(headline).toContain('相次ぐ')
    expect(text).toContain('手をついて、手首をけがする人も多いです')
    expect(words(53).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
    expect(word(53, '溶け')).toMatchObject({ base: '溶ける', dictId: '1546070' })
    expect(word(53, 'つい')).toMatchObject({ dictId: '1456890', sense: 2 })
    expect(word(53, '早い')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(word(53, '歩幅')?.dictId).toBe('1954700')
    expect(word(53, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 54: 雪野スキー場 (特急 about two hours; bus 十分 じゅっぷん from 雪野温泉), over 百五十センチ, beginner lessons at weekends', () => {
    const { headline, text } = item(54).src
    expect(headline).toContain('雪野スキー場')
    expect(text).toContain('市から特急で約二時間の雪野スキー場')
    expect(text).toContain('雪野温泉からバスで十分ほど')
    expect(word(54, 'スキー場')).toMatchObject({ reading: 'すきーじょう', dictId: '1067860' })
    expect(word(54, '十分')).toMatchObject({ reading: 'じゅっぷん', dictId: '1335070' })
    expect(word(54, '今週末')?.dictId).toBe('2100500')
    expect(word(54, '雪野')).toMatchObject({ reading: 'ゆきの', gloss: expect.stringContaining('Yukino') })
    expect(word(54, '約')?.dictId).toBe('1538100')
    expect(word(54, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(54, 'ため')).toMatchObject({ dictId: '1157080', sense: 1 })
    expect(word(54, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 55: more winter tourists at 雪野温泉 (二割), ryokans nearly full at weekends, 温泉まんじゅう; 温泉街, 土産物屋 merged', () => {
    const { text } = item(55).src
    expect(text).toContain('去年の同じころより二割多い')
    expect(text).toContain('週末はどの旅館もほとんど満室です')
    expect(text).toContain('名物の温泉まんじゅう')
    expect(word(55, '温泉街')).toMatchObject({ reading: 'おんせんがい', dictId: '2779390' })
    expect(word(55, '土産物屋')).toMatchObject({ reading: 'みやげものや', dictId: '1943740' })
    expect(word(55, '雪野')?.reading).toBe('ゆきの')
    expect(word(55, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 56: 雪野温泉\'s snow festival on 6–7 Feb, a five-metre castle; 六日 むいか, 七日 なのか, 二日間 ふつかかん, 高さ merged', () => {
    expect(item(56).src.text).toContain('来月六日と七日に開かれる雪まつり')
    expect(item(56).src.text).toContain('高さ五メートルのお城')
    expect(word(56, '六日')).toMatchObject({ reading: 'むいか', dictId: '1561470' })
    expect(word(56, '七日')).toMatchObject({ reading: 'なのか', dictId: '1579630' })
    expect(word(56, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(56, '高さ')).toMatchObject({ reading: 'たかさ', dictId: '1283200' })
    expect(word(56, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
})
