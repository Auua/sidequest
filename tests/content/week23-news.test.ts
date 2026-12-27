// The week 23 news items (content/news/day155.yaml … day161.yaml) and day files, compiled with the real dictionary.
// 憲法記念日 (national: sunny, 上り crowding from the evening, peak 五日 afternoon), みどりの日 (the 市's 植物園 free,
// about 三千本 つつじ at their best), こどもの日 (the river's 鯉のぼり on their last day; 菖蒲湯 at the 市's 銭湯 tonight),
// 連休明け (commuter crowds back, 駐輪場 almost full by 八時, 五月病 advice), 母の日 orders (Sunday-morning deliveries
// filling at some shops), 初夏の陽気 (二十七度 at 二時; 熱中症 in May), and 母の日 (a survey: 花 first; ありがとう).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [155, 156, 157, 158, 159, 160, 161]
const DATES: Record<number, [string, string, string]> = {
  155: ['2027-05-03', '月曜日', '百五十五日目'],
  156: ['2027-05-04', '火曜日', '百五十六日目'],
  157: ['2027-05-05', '水曜日', '百五十七日目'],
  158: ['2027-05-06', '木曜日', '百五十八日目'],
  159: ['2027-05-07', '金曜日', '百五十九日目'],
  160: ['2027-05-08', '土曜日', '百六十日目'],
  161: ['2027-05-09', '日曜日', '百六十一日目'],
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

describe.skipIf(!hasData)('week 23 news', () => {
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
  it('story rulings: holidays to 五日, 上り peak on 五日, the 鯉のぼり end today, the 菖蒲湯, back on Thursday, 二十七度', () => {
    expect(item(155).src.text).toContain('混雑のピークは五日の午後になる見込みです')
    expect(item(156).src.text).toContain('きょう五月四日はみどりの日で')
    expect(item(157).src.text).toContain('きょうが最後の日で')
    expect(item(157).src.text).toContain('菖蒲湯が楽しめます')
    expect(item(158).src.text).toContain('五連休が終わって、きょうから仕事や学校が始まった人も多く')
    expect(item(159).src.text).toContain('日曜日の午前中の配達は、残りが少なくなっている店もあるそうです')
    expect(item(160).src.text).toContain('午後二時に二十七度になりました')
    expect(item(161).src.text).toContain('きょう五月九日は母の日です')
  })
  it('day 155: 憲法記念日, eighty years; sunny; 上り from the evening; pins', () => {
    const { headline, text } = item(155).src
    expect(headline).toBe('きょうは憲法記念日、各地で晴れ')
    expect(text).toContain('八十年前のこの日に、今の日本の憲法が始まったことを記念する日')
    expect(all(155, '憲法記念日')).toHaveLength(2)
    expect(all(155, '憲法記念日').every((t) => t.reading === 'けんぽうきねんび' && t.dictId === '1257630')).toBe(true)
    expect(word(155, '三日')).toMatchObject({ reading: 'みっか', dictId: '1301330', sense: 0 })
    expect(word(155, '日本')).toMatchObject({ reading: 'にほん', dictId: '1582710' })
    expect(word(155, '観光地')).toMatchObject({ reading: 'かんこうち', dictId: '1214890' })
    expect(word(155, '五日')).toMatchObject({ reading: 'いつか', dictId: '1268570', sense: 0 })
    expect(word(155, '上り')).toMatchObject({ dictId: '1352510', sense: 2 })
    expect(word(155, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 156: the 植物園 free (normally 三百円); about 三千本 つつじ till mid-month; pins', () => {
    const { headline, text } = item(156).src
    expect(headline).toBe('みどりの日、市の植物園が無料に')
    expect(text).toContain('ふだん大人三百円の入園料が無料になりました')
    expect(text).toContain('今月の半ばごろまで楽しめるそうです')
    expect(all(156, '植物園')).toHaveLength(4)
    expect(all(156, '植物園').every((t) => t.reading === 'しょくぶつえん' && t.dictId === '1357310')).toBe(true)
    expect(word(156, '四日')).toMatchObject({ reading: 'よっか', dictId: '1307320', sense: 0 })
    expect(word(156, '入園料')).toMatchObject({ reading: 'にゅうえんりょう', dictId: '1791790', sense: 1 })
    expect(word(156, '三百円')).toMatchObject({ reading: 'さんびゃくえん', gloss: 'three hundred yen' })
    expect(word(156, '三千本')?.reading).toBe('さんぜんぼん')
    expect(word(156, '三千本')?.gloss).toBeDefined()
    expect(word(156, '迎え')).toMatchObject({ dictId: '1253190', sense: 3 })
    expect(word(156, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 5 })
    expect(word(156, '木の下')?.reading).toBe('きのした')
  })
  it('day 157: the 鯉のぼり\'s last day, taken down tomorrow morning; paper 鯉のぼり on the 土手; 菖蒲湯; pins', () => {
    const { headline, text } = item(157).src
    expect(headline).toBe('こどもの日、川の鯉のぼりはきょうまで')
    expect(text).toContain('あすの朝、地元のグループが片づける')
    expect(all(157, '鯉のぼり')).toHaveLength(4)
    expect(word(157, '川沿い')).toMatchObject({ reading: 'かわぞい', dictId: '1390040' })
    expect(word(157, '菖蒲湯')).toMatchObject({ reading: 'しょうぶゆ', dictId: '1829470' })
    expect(word(157, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 158: crowds back; 駐輪場 almost full by 八時; 五月病; sunlight in the morning; pins', () => {
    const { headline, text } = item(158).src
    expect(headline).toBe('連休明け、通勤ラッシュ戻る')
    expect(text).toContain('駅前の駐輪場も、八時ごろには、ほとんどいっぱいになりました')
    expect(all(158, '連休明け')).toHaveLength(2)
    expect(all(158, '連休明け').every((t) => t.reading === 'れんきゅうあけ' && t.dictId === '1916630')).toBe(true)
    expect(word(158, '五月病')).toMatchObject({ reading: 'ごがつびょう', dictId: '1693080' })
    expect(word(158, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 2 })
  })
  it('day 159: carnation orders up; Sunday-morning deliveries filling; pink and orange too; pins', () => {
    const { headline, text } = item(159).src
    expect(headline).toBe('母の日の花、予約が増える')
    expect(text).toContain('ピンクやオレンジのカーネーションも人気だ')
    expect(word(159, '午前中')).toMatchObject({ reading: 'ごぜんちゅう', dictId: '1269070' })
    expect(word(159, '方')).toMatchObject({ reading: 'かた', dictId: '1516925', sense: 1 })
    expect(word(159, '追わ')).toMatchObject({ dictId: '1432410', sense: 4 })
  })
  it('day 160: 二十七度; cycling on the river path; tomorrow as hot; 熱中症; pins', () => {
    const { headline, text } = item(160).src
    expect(headline).toBe('初夏の陽気、二十七度まで上がる')
    expect(text).toContain('川沿いの道を自転車で走る人')
    expect(all(160, '陽気').every((t) => t.dictId === '1546990' && t.sense === 1)).toBe(true)
    expect(word(160, '熱中症')).toMatchObject({ reading: 'ねっちゅうしょう', dictId: '2097700' })
    expect(word(160, '暑さ')).toMatchObject({ reading: 'あつさ', dictId: '1343480' })
    expect(word(160, '休む')).toMatchObject({ dictId: '1227560', sense: 1 })
  })
  it('day 161: the survey (花, お菓子, a meal); mothers: ありがとう; a boy\'s one carnation; pins', () => {
    const { headline, text } = item(161).src
    expect(headline).toBe('母の日のプレゼント、一位は「花」')
    expect(text).toContain('いちばん多かったのは「花」で、次が「お菓子」、その次が「一緒に食事に行く」でした')
    expect(word(161, '一位')).toMatchObject({ reading: 'いちい', dictId: '1161020', sense: 0 })
    expect(word(161, '九日')).toMatchObject({ reading: 'ここのか', dictId: '1243850', sense: 0 })
    expect(word(161, '一本')).toMatchObject({ reading: 'いっぽん', dictId: '1166600', sense: 0 })
  })
})
