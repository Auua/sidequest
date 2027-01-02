// The week 10 news items (content/news/day64.yaml … day70.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): the first cedar pollen, 節分 tomorrow (恵方 北北西 as day 61; 豆まき at
// 駅の近くの神社 at 十一時), the 豆まき held, 立春 and white plums in 中央公園, a heavy pollen forecast (day68-hay-fever),
// baking chocolate short before Valentine's (day69-ingredients), and the white plums in full bloom (梅まつり to 21 Feb).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [64, 65, 66, 67, 68, 69, 70]
const DATES: Record<number, [string, string, string]> = {
  64: ['2027-02-01', '月曜日', '六十四日目'],
  65: ['2027-02-02', '火曜日', '六十五日目'],
  66: ['2027-02-03', '水曜日', '六十六日目'],
  67: ['2027-02-04', '木曜日', '六十七日目'],
  68: ['2027-02-05', '金曜日', '六十八日目'],
  69: ['2027-02-06', '土曜日', '六十九日目'],
  70: ['2027-02-07', '日曜日', '七十日目'],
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

describe.skipIf(!hasData)('week 10 news', () => {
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
  it('day 64: first cedar pollen yesterday, a week early, heavy from mid-February; 一週間 いっしゅうかん', () => {
    const { headline, text } = item(64).src
    expect(headline).toContain('スギの花粉')
    expect(text).toContain('例年より一週間ぐらい早く')
    expect(text).toContain('二月の中ごろから')
    expect(word(64, '一週間')).toMatchObject({ reading: 'いっしゅうかん' })
    expect(word(64, '花粉')?.dictId).toBe('1194890')
  })
  it('day 65: 節分 tomorrow, 恵方 北北西 (as day 61), 豆まき at 駅の近くの神社 at 十一時, maybe snow', () => {
    const { text } = item(65).src
    expect(text).toContain('今年の恵方は北北西')
    expect(text).toContain('駅の近くの神社では、あしたの午前十一時から、豆まきが行われます')
    expect(text).toContain('雪がちらつくかもしれません')
    expect(word(65, '北北西')).toMatchObject({ reading: 'ほくほくせい', dictId: '1603440' })
    expect(word(65, '恵方巻')).toMatchObject({ reading: 'えほうまき', dictId: '2535940' })
    expect(word(65, '豆まき')).toMatchObject({ reading: 'まめまき', dictId: '1450040', sense: 1 })
    expect(word(65, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 66: 豆まき held at the shrine, about 三百人, 鬼は外、福は内, a 鬼 mask; 手 て, お面 merged, いる not 要る', () => {
    const { text } = item(66).src
    expect(text).toContain('約三百人が集まりました')
    expect(text).toContain('「鬼は外、福は内」')
    expect(word(66, '手')).toMatchObject({ reading: 'て' })
    expect(word(66, 'お面')).toMatchObject({ reading: 'おめん', dictId: '2853876' })
    expect(word(66, '豆まき')).toMatchObject({ dictId: '1450040', sense: 1 })
    expect(word(66, '中')).toMatchObject({ dictId: '1423310', sense: 3 })
    expect(word(66, '伸ばし')).toMatchObject({ dictId: '1600290', sense: 2 })
    expect(word(66, '出す')).toMatchObject({ dictId: '1338180', sense: 8 })
    expect(words(66).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 67: 立春, some white plums in full bloom, red still mostly in bud; 寒さ merged, 上 "in terms of"', () => {
    const { text } = item(67).src
    expect(text).toContain('暦の上では春が始まります')
    expect(text).toContain('満開になった木もあります')
    expect(text).toContain('赤い梅は、まだつぼみが多いです')
    expect(word(67, '寒さ')).toMatchObject({ reading: 'さむさ', dictId: '1210390' })
    expect(word(67, '上')).toMatchObject({ dictId: '1352130', sense: 6 })
  })
  it('day 68: about twice last year\'s pollen, heaviest end of Feb – mid-March; 洗濯物 せんたくもの, 払う "brush off"', () => {
    const { text } = item(68).src
    expect(text).toContain('去年の約二倍の花粉が飛ぶ見込み')
    expect(text).toContain('二月の終わりから三月の中ごろ')
    expect(word(68, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(68, '払い')).toMatchObject({ dictId: '1501620', sense: 1 })
    expect(word(68, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(68, 'ため')).toMatchObject({ dictId: '1157080', sense: 2 })
    expect(word(68, '終わり')?.dictId).toBe('1589590')
    expect(word(68, '前')).toMatchObject({ dictId: '1392580', sense: 1 })
  })
  it('day 69: baking chocolate and fresh cream short, sold out by afternoon, stock every morning; 午前中 merged, 用 "for"', () => {
    const { text } = item(69).src
    expect(text).toContain('お菓子作り用のチョコレートや生クリーム')
    expect(text).toContain('午後には売り切れる店もあります')
    expect(text).toContain('材料は毎朝入りますから、午前中に来てください')
    expect(word(69, '午前中')).toMatchObject({ reading: 'ごぜんちゅう', dictId: '1269070' })
    expect(word(69, '用')).toMatchObject({ dictId: '1546200', sense: 2 })
    expect(word(69, '前')).toMatchObject({ dictId: '1392580', sense: 1 })
  })
  it('day 70: white plums in full bloom, red opening (見ごろ mid next week), 梅まつり until 二月二十一日', () => {
    const { text } = item(70).src
    expect(text).toContain('中央公園の白い梅が、満開になりました')
    expect(text).toContain('見ごろは来週の中ごろ')
    expect(text).toContain('梅まつりは、二月二十一日までです')
    expect(word(70, '二十一日')).toMatchObject({ reading: 'にじゅういちにち', dictId: '2737910', sense: 0 })
    expect(word(70, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
    expect(words(70).filter((t) => t.surface === 'い').every((t) => t.dictId === '1577980')).toBe(true)
  })
})
