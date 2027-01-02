// The week 30 news items (content/news/day204.yaml … day210.yaml) and day files, compiled with the real dictionary.
// 夏至 (sunrise before 五時, sunset about 七時十五分, rain; heavy rain into tomorrow), heavy rain delaying morning trains
// up to 三十分 (遅延証明書 at the gates and on the railway's site), the 市立かえで台高校 robot club winning a regional
// contest (nationals in August), the first 熱帯夜 expected tonight (水分, エアコン and the timer), つばめ台病院's
// waiting-number system at reception (a paper slip or the smartphone; not 大川商事), the 茅の輪 at 駅の近くの神社
// (26–30 June; 一礼, 左・右・左, a figure eight; the paper 人形), and half the year gone (a survey: about 三割 keep goals).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [204, 205, 206, 207, 208, 209, 210]
const DATES: Record<number, [string, string, string]> = {
  204: ['2027-06-21', '月曜日', '二百四日目'],
  205: ['2027-06-22', '火曜日', '二百五日目'],
  206: ['2027-06-23', '水曜日', '二百六日目'],
  207: ['2027-06-24', '木曜日', '二百七日目'],
  208: ['2027-06-25', '金曜日', '二百八日目'],
  209: ['2027-06-26', '土曜日', '二百九日目'],
  210: ['2027-06-27', '日曜日', '二百十日目'],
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

describe.skipIf(!hasData)('week 30 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored, reviewed and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
    expect(src.review).toBe('ai-checked')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person, no client and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(/山口|藤井|佐藤|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|まるや|さくら台|大川|商事|ショールーム/u)
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 204: 夏至 Mon 21 June; sunrise before 五時, sunset about 七時十五分; rain; heavy rain into tomorrow', () => {
    const { headline, text } = item(204).src
    expect(headline).toBe('夏至、昼が一年で一番長い日')
    expect(text).toContain('きょう六月二十一日は「夏至」で、一年でいちばん昼が長い日です')
    expect(text).toContain('日の出は午前五時前、日の入りは午後七時十五分ごろ')
    expect(text).toContain('きょうも朝から雨が続き')
    expect(text).toContain('雨はあすにかけて強くなる見込み')
    expect(word(204, '夏至')).toMatchObject({ reading: 'げし' })
    expect(word(204, '冬至')).toMatchObject({ reading: 'とうじ' })
    expect(word(204, '二十分')).toMatchObject({ reading: 'にじゅっぷん', gloss: 'twenty minutes' })
  })
  it('day 205: heavy rain; morning trains up to 三十分 late; 遅延証明書 at the gates and on the website', () => {
    const { headline, text } = item(205).src
    expect(headline).toBe('大雨、朝の電車に遅れ')
    expect(text).toContain('朝の通勤時間帯の電車が最大三十分ほど遅れ')
    expect(text).toContain('遅延証明書は、駅の改札のほか、鉄道会社のホームページでも発行しています')
    expect(text).toContain('雨は夕方にかけて弱まる見込み')
    expect(word(205, '三十分')).toMatchObject({ reading: 'さんじゅっぷん', gloss: 'thirty minutes' })
    expect(word(205, '遅延証明書')?.reading ?? words(205).filter((t) => '遅延証明書'.includes(t.surface)).map((t) => t.reading).join('')).toBe('ちえんしょうめいしょ')
  })
  it('day 206: the fictional 市立かえで台高校 robot club wins a regional contest; no real school; nationals in August', () => {
    const { headline, text } = item(206).src
    expect(headline).toBe('地元の高校生、ロボット大会で優勝')
    expect(text).toContain('市立かえで台高校のロボット部が、日曜日に開かれた地方のロボット大会で優勝しました')
    expect(text).toContain('残り十秒で最後のボールを入れて、逆転で勝ちました')
    expect(text).toContain('八月の全国大会に出場します')
    expect(text).not.toMatch(/高等学校|学園|大学/u)
    expect(words(206).filter((t) => t.surface === 'かえで台').every((t) => t.reading === 'かえでだい')).toBe(true)
    expect(words(206).filter((t) => t.surface === 'かえで台')).toHaveLength(2)
  })
  it('day 207: the first 熱帯夜 expected tonight (Thu 24 June); 二十五度; water and the エアコン timer', () => {
    const { headline, text } = item(207).src
    expect(headline).toBe('今夜、今年初めての熱帯夜か')
    expect(text).toContain('今夜は市内の気温が二十五度より下がらず、今年初めての「熱帯夜」になる見込みです')
    expect(text).toContain('寝る前にコップ一杯の水を飲み')
    expect(text).toContain('タイマー')
    expect(word(207, '熱帯夜')).toMatchObject({ reading: 'ねったいや' })
    expect(word(207, '一杯')).toMatchObject({ reading: 'いっぱい', dictId: '1165670', sense: 0 })
  })
  it('day 208: つばめ台病院 starts a waiting-number system at reception; a slip or the smartphone; not 大川商事', () => {
    const { headline, text } = item(208).src
    expect(headline).toBe('地元の病院、受付に順番待ちの新システム')
    expect(text).toContain('市内のつばめ台病院は、きょうから、受付で順番を待つための新しいシステムを始めました')
    expect(text).toContain('スマートフォンで番号を取ることができ')
    expect(text).toContain('お年寄りにも好評だった')
    expect(word(208, '待合室')).toMatchObject({ reading: 'まちあいしつ' })
    expect(word(208, 'つばめ台')).toMatchObject({ reading: 'つばめだい' })
  })
  it('day 209: the 茅の輪 at 駅の近くの神社, 26–30 June; 一礼, 左・右・左 as a figure eight; the paper 人形', () => {
    const { headline, text } = item(209).src
    expect(headline).toBe('夏越の祓、駅の近くの神社に茅の輪')
    expect(text).toContain('輪の前で一礼してから、左回り、右回り、左回りと、八の字を書くように三回くぐります')
    expect(text).toContain('きょう二十六日から三十日の水曜日まで')
    expect(text).toContain('紙の人形に名前を書いて、息をふきかけて納める')
    expect(word(209, '夏越の祓')).toMatchObject({ reading: 'なごしのはらえ', dictId: '2244600' })
    expect(words(209).filter((t) => t.surface === '茅の輪').every((t) => t.reading === 'ちのわ' && t.dictId === '2244590')).toBe(true)
    expect(word(209, '人形')).toMatchObject({ reading: 'ひとがた', gloss: 'paper figure (for purification)' })
  })
  it('day 210: half the year ends Wed 30 June; a survey of 千人: about 三割 keep their goals', () => {
    const { headline, text } = item(210).src
    expect(headline).toBe('一年の半分、目標は続いている？')
    expect(text).toContain('今週の水曜日、六月三十日で、今年も半分が終わります')
    expect(text).toContain('「続けている」と答えた人は三割ほどでした')
    expect(word(210, '聞い')).toMatchObject({ dictId: '1591110', sense: 2 })
  })
})
