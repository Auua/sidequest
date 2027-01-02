// The week 14 news items (content/news/day92.yaml … day98.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): 年度末 on Mon 1 Mar (city hall counters and the 駅前のデパート busy before April),
// ちらし寿司 ingredients selling at the 駅前のスーパー the day before ひな祭り, a kindergarten's ひな祭り in paper hats
// and the 中央公園's peach blossom at its best, もうすぐ啓蟄 (early March, no date; warmer towards the weekend),
// 送別会 season (book early; two-hour 飲み放題), the spring outing season (bus tours, strawberry picking),
// and a warm Sunday (18°C).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [92, 93, 94, 95, 96, 97, 98]
const DATES: Record<number, [string, string, string]> = {
  92: ['2027-03-01', '月曜日', '九十二日目'],
  93: ['2027-03-02', '火曜日', '九十三日目'],
  94: ['2027-03-03', '水曜日', '九十四日目'],
  95: ['2027-03-04', '木曜日', '九十五日目'],
  96: ['2027-03-05', '金曜日', '九十六日目'],
  97: ['2027-03-06', '土曜日', '九十七日目'],
  98: ['2027-03-07', '日曜日', '九十八日目'],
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

describe.skipIf(!hasData)('week 14 news', () => {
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
  it('day 92: 年度末 from today, 三月; city hall counters busy with moving paperwork; the デパート selling school things; pins', () => {
    const { headline, text } = item(92).src
    expect(headline).toBe('年度末、市役所も店も大忙し')
    expect(text).toContain('きょうから三月です')
    expect(text).toContain('三月は年度末で')
    expect(text).toContain('引っ越しの手続きをする人が増えて、窓口が混んでいます')
    expect(text).toContain('駅前のデパートでも、ランドセル')
    expect(text).toContain('三月の終わりの週は特に混みます')
    expect(word(92, '年度末')).toMatchObject({ reading: 'ねんどまつ', dictId: '2012740' })
    expect(word(92, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
    expect(word(92, '持っ')).toMatchObject({ dictId: '1315720', sense: 1 })
  })
  it('day 93: ひな祭り tomorrow (三月三日); the 駅前のスーパー selling ちらし寿司 ingredients (錦糸卵, えび, いくら); pins', () => {
    const { headline, text } = item(93).src
    expect(headline).toContain('ちらし寿司の材料が人気')
    expect(text).toContain('あしたは三月三日、ひな祭りです')
    expect(text).toContain('駅前のスーパーでは、ちらし寿司の材料がよく売れています')
    expect(text).toContain('錦糸卵やえび、いくら')
    expect(text).toContain('きょうのうちに買っておく')
    expect(word(93, '三日')).toMatchObject({ reading: 'みっか', dictId: '1301330', sense: 0 })
    expect(word(93, 'ちらし寿司')).toMatchObject({ reading: 'ちらしずし', dictId: '1303450' })
    expect(word(93, '錦糸卵')).toMatchObject({ reading: 'きんしたまご', dictId: '2828199' })
    expect(word(93, 'すし酢')).toMatchObject({ reading: 'すしず', dictId: '2848842' })
    expect(word(93, 'うち')).toMatchObject({ dictId: '1457730', sense: 1 })
  })
  it('day 94: a kindergarten\'s ひな祭り this morning (paper hats, songs, ひなあられ); peach blossom at its best in 中央公園; pins', () => {
    const { headline, text } = item(94).src
    expect(headline).toContain('幼稚園でひな祭り')
    expect(text).toContain('市内の幼稚園では、けさ、ひな祭りの会がありました')
    expect(text).toContain('紙の帽子をかぶって、ひな人形の前で歌を歌いました')
    expect(text).toContain('中央公園では、桃の花が見ごろになっています')
    expect(word(94, 'ひなあられ')).toMatchObject({ reading: 'ひなあられ', dictId: '2624730' })
    expect(word(94, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
  })
  it('day 95: もうすぐ啓蟄 in early March with no date; insects wake; warmer towards the weekend; pins', () => {
    const { headline, text } = item(95).src
    expect(headline).toBe('もうすぐ啓蟄、虫も目を覚ます')
    expect(text).toContain('三月の初めになって、もうすぐ啓蟄です')
    expect(text).not.toMatch(/[一二三四五六七八九十]+日/u)
    expect(text).toContain('週末にかけて、さらに暖かくなる見込み')
    expect(word(95, '啓蟄')).toMatchObject({ reading: 'けいちつ' })
    expect(word(95, '間')).toMatchObject({ reading: 'あいだ', dictId: '1215230', sense: 1 })
    expect(word(95, '土')).toMatchObject({ reading: 'つち', dictId: '1445270', sense: 0 })
    expect(word(95, '目を覚ます')).toMatchObject({ reading: 'めをさます', dictId: '1535200', sense: 0 })
    expect(word(95, '出')).toMatchObject({ dictId: '1338240', sense: 4 })
    expect(word(95, 'い')?.dictId).toBe('1577980')
    expect(word(95, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 96: 送別会 season; Friday nights busy, book early; two-hour 飲み放題; no drink-driving; pins', () => {
    const { headline, text } = item(96).src
    expect(headline).toBe('送別会シーズン、店の予約は早めに')
    expect(text).toContain('三月は、送別会のシーズンです')
    expect(text).toContain('金曜日の夜が特に混んでいて、予約が取りにくい')
    expect(text).toContain('時間が二時間と決まっている店が多い')
    expect(word(96, '送別会')).toMatchObject({ reading: 'そうべつかい', dictId: '1402860' })
    expect(word(96, '飲み放題')).toMatchObject({ reading: 'のみほうだい', dictId: '1169840' })
    expect(word(96, '気をつけ')?.dictId).toBe('1591990')
    expect(word(96, '取り')).toMatchObject({ dictId: '1326980', sense: 9 })
    expect(word(96, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 97: the spring outing season; weekend bus tours from the station to the city\'s farms; strawberry picking; pins', () => {
    const { headline, text } = item(97).src
    expect(headline).toBe('春の行楽シーズン、いちご狩りが人気')
    expect(text).toContain('駅前から、市内の農家を回るバスツアーが出ています')
    expect(text).toContain('三十分、好きなだけいちごを食べられます')
    expect(word(97, 'いちご狩り')).toMatchObject({ reading: 'いちごがり', gloss: 'strawberry picking' })
    expect(word(97, 'ビニールハウス')).toMatchObject({ dictId: '1105590' })
    expect(word(97, '出')).toMatchObject({ dictId: '1338240', sense: 1 })
  })
  it('day 98: a warm, sunny Sunday, 十八度 like mid-April; people walking in 中央公園; cooler at night; pins', () => {
    const { headline, text } = item(98).src
    expect(headline).toBe('春の陽気、気温は十八度まで')
    expect(text).toContain('昼の気温は十八度まで上がって')
    expect(text).toContain('夜は気温が下がる')
    expect(word(98, '陽気')).toMatchObject({ dictId: '1546990', sense: 1 })
    expect(word(98, 'い')?.dictId).toBe('1577980')
    expect(word(98, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
})
