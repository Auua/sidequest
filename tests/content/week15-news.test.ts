// The week 15 news items (content/news/day99.yaml … day105.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): 新年度 three weeks away (queues for commuter passes, stationery for the new term, removal
// firms booked up), the first 開花予想 (this 市 about 24 Mar, 満開 about 1 Apr; 中央公園), a spring-clean tip piece (wash
// winter clothes before putting them away; the 駅前のスーパー's 大掃除 corner again), junior high graduations (elementary
// next week), the ダイヤ改正 from Sat 13 Mar (trains every five minutes in the morning rush, fewer late at night),
// White Day sweets at the 駅前のデパート, and the first 開花 in the south (this 市 still about 24 Mar).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [99, 100, 101, 102, 103, 104, 105]
const DATES: Record<number, [string, string, string]> = {
  99: ['2027-03-08', '月曜日', '九十九日目'],
  100: ['2027-03-09', '火曜日', '百日目'],
  101: ['2027-03-10', '水曜日', '百一日目'],
  102: ['2027-03-11', '木曜日', '百二日目'],
  103: ['2027-03-12', '金曜日', '百三日目'],
  104: ['2027-03-13', '土曜日', '百四日目'],
  105: ['2027-03-14', '日曜日', '百五日目'],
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

describe.skipIf(!hasData)('week 15 news', () => {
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
  it('day 99: 新年度 three weeks away; commuter-pass queues; stationery for the new term; removal firms booked; pins', () => {
    const { headline, text } = item(99).src
    expect(headline).toBe('新年度に向けて、定期券売り場に列')
    expect(text).toContain('四月の新年度まで、あと三週間ほどになりました')
    expect(text).toContain('駅の定期券売り場では')
    expect(text).toContain('駅前の文房具店では、ノートや筆箱など')
    expect(text).toContain('希望の日に引っ越しができないこともあるそうです')
    expect(text).toContain('使い始める日の二週間前から買えます')
    expect(all(99, '定期券').every((t) => t.reading === 'ていきけん' && t.dictId === '1435510')).toBe(true)
    expect(word(99, '新学期')).toMatchObject({ reading: 'しんがっき', dictId: '1361560' })
    expect(word(99, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 100: the first 開花予想; this 市 about 三月二十四日, 満開 about 四月一日; 中央公園; pins', () => {
    const { headline, text } = item(100).src
    expect(headline).toBe('桜の開花予想、市内は三月二十四日ごろ')
    expect(text).toContain('今年初めての桜の開花予想を発表しました')
    expect(text).toContain('三月二十四日ごろに咲き始めて、四月一日ごろに満開になる見込みです')
    expect(text).toContain('中央公園には桜の木がたくさんあって')
    expect(all(100, '二十四日').every((t) => t.reading === 'にじゅうよっか' && t.dictId === '1629300' && t.sense === 0)).toBe(true)
    expect(word(100, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(100, '三日')).toMatchObject({ reading: 'みっか', dictId: '1301330', sense: 1 })
    expect(word(100, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(all(100, 'そう').every((t) => t.dictId === '1006610')).toBe(true)
  })
  it('day 101: putting winter clothes away (wash or dry-clean first); windows on calm days; the スーパー\'s 大掃除 corner; pins', () => {
    const { headline, text } = item(101).src
    expect(headline).toBe('冬物をしまう前に、春の大掃除')
    expect(text).toContain('冬のコートやセーターをしまう季節になりました')
    expect(text).toContain('クリーニングに出しておくと、虫がつきにくくなるそうです')
    expect(text).toContain('駅前のスーパーには、十二月に続いて、大掃除のコーナーができて')
    expect(all(101, '大掃除').every((t) => t.reading === 'おおそうじ' && t.dictId === '1414390')).toBe(true)
    expect(word(101, '冬物')).toMatchObject({ reading: 'ふゆもの', dictId: '1446140' })
    expect(word(101, '防虫剤')).toMatchObject({ reading: 'ぼうちゅうざい', dictId: '1520520' })
    expect(word(101, '出し')).toMatchObject({ dictId: '1338180', sense: 4 })
    expect(word(101, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 102: junior high graduations in the 市 today; diplomas, photos in the schoolyard; elementary schools next week; pins', () => {
    const { headline, text } = item(102).src
    expect(headline).toBe('市内の中学校で卒業式、校庭で記念写真')
    expect(text).toContain('きょう、市内の多くの中学校で卒業式がありました')
    expect(text).toContain('校長先生から卒業証書を受け取りました')
    expect(text).toContain('市内の小学校の卒業式は、来週行われます')
    expect(all(102, '卒業式').every((t) => t.reading === 'そつぎょうしき' && t.dictId === '1405920')).toBe(true)
    expect(word(102, '卒業証書')).toMatchObject({ reading: 'そつぎょうしょうしょ', dictId: '1405930' })
    expect(all(102, '一人').every((t) => t.reading === 'ひとり' && t.dictId === '1576150' && t.sense === 0)).toBe(true)
  })
  it('day 103: the ダイヤ改正 from Sat 三月十三日; every five minutes in the morning rush; fewer late trains; times shift by minutes; pins', () => {
    const { headline, text } = item(103).src
    expect(headline).toBe('あしたからダイヤ改正、朝は五分ごとに')
    expect(text).toContain('あしたの土曜日、三月十三日から、市内を走る電車のダイヤが変わります')
    expect(text).toContain('電車が五分ごとに来るようになって')
    expect(text).toContain('夜遅い時間の電車は少し減ります')
    expect(text).toContain('発車の時刻が数分変わる電車も多い')
    expect(all(103, 'ダイヤ').every((t) => t.dictId === '2855660' && t.sense === 0)).toBe(true)
    expect(word(103, '十三日')).toMatchObject({ reading: 'じゅうさんにち', dictId: '2737290', sense: 0 })
    expect(word(103, '数分')).toMatchObject({ reading: 'すうふん', dictId: '2182750' })
    expect(word(103, '気をつけ')?.dictId).toBe('1591990')
  })
  it('day 104: ホワイトデー tomorrow (三月十四日); the デパート\'s basement sweets corner; handkerchiefs popular too; pins', () => {
    const { headline, text } = item(104).src
    expect(headline).toContain('あしたはホワイトデー')
    expect(text).toContain('あしたは三月十四日、ホワイトデーです')
    expect(text).toContain('駅前のデパートでは、地下のお菓子売り場にホワイトデーのコーナーができて')
    expect(text).toContain('会社でチョコレートをもらったので、お返しを買いに来ました')
    expect(text).not.toContain('ハンドクリーム') // ハルト's Christmas gift (day 25); keep the news off it
    expect(word(104, '十四日')).toMatchObject({ reading: 'じゅうよっか', dictId: '1629290', sense: 0 })
    expect(all(104, 'ホワイトデー').every((t) => t.dictId === '1123060')).toBe(true)
    expect(all(104, 'そう').every((t) => t.dictId === '1006650' && t.sense === 1)).toBe(true)
  })
  it('day 105: the first 開花 in the south, four days early; this 市 still about 三月二十四日; buds in 中央公園; pins', () => {
    const { headline, text } = item(105).src
    expect(headline).toBe('南の地方で桜が開花、市内は二十四日ごろ')
    expect(text).toContain('南の地方の気象台が、今年初めて桜の開花を発表しました')
    expect(text).toContain('予想どおり、三月二十四日ごろに咲き始める見込みです')
    expect(text).toContain('中央公園の桜も、つぼみが少しずつ大きくなってきました')
    expect(word(105, '四日')).toMatchObject({ reading: 'よっか', dictId: '1307320', sense: 1 })
    expect(word(105, '二十四日')).toMatchObject({ reading: 'にじゅうよっか', dictId: '1629300', sense: 0 })
    expect(word(105, '予想どおり')).toMatchObject({ reading: 'よそうどおり', dictId: '1543180' })
    expect(word(105, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
})
