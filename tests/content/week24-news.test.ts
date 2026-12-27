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
const DAYS = [162, 163, 164, 165, 166, 167, 168]
const DATES: Record<number, [string, string, string]> = {
  162: ['2027-05-10', '月曜日', '百六十二日目'],
  163: ['2027-05-11', '火曜日', '百六十三日目'],
  164: ['2027-05-12', '水曜日', '百六十四日目'],
  165: ['2027-05-13', '木曜日', '百六十五日目'],
  166: ['2027-05-14', '金曜日', '百六十六日目'],
  167: ['2027-05-15', '土曜日', '百六十七日目'],
  168: ['2027-05-16', '日曜日', '百六十八日目'],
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

describe.skipIf(!hasData)('week 24 news', () => {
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
  it('story rulings: sunny days go on; rain only late on Thursday; the festival today and tomorrow, お神輿 at 十一時; dry Sunday', () => {
    expect(item(162).src.text).toContain('今週も、しばらく晴れの日が続く見込みです')
    expect(item(165).src.text).toContain('夜遅くに雨が降り始める')
    expect(item(165).src.text).toContain('あすの朝までにはやむ見込みです')
    expect(item(167).src.text).toContain('駅の近くの神社でも、きょうとあすの二日間、例大祭が行われます')
    expect(item(167).src.text).toContain('午前十一時にお神輿が神社を出て')
    expect(item(168).src.text).toContain('絶好の洗濯日和')
  })
  it('day 162: UV near midsummer strength, ten to two; sunscreen for cyclists; pins', () => {
    const { headline, text } = item(162).src
    expect(headline).toBe('五月の紫外線、真夏に近い強さに')
    expect(text).toContain('午前十時ごろから午後二時ごろまでが、特に強くなります')
    expect(text).toContain('自転車で通勤や通学をする人')
    expect(all(162, '日焼け止め')).toHaveLength(2)
    expect(all(162, '日焼け止め').every((t) => t.reading === 'ひやけどめ' && t.dictId === '1730470')).toBe(true)
    expect(word(162, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 0 })
    expect(word(162, '入っ')).toMatchObject({ dictId: '1465590', sense: 8 })
    expect(word(162, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 163: twelve new hires at a company present by group; phone and 名刺 acted out; pins', () => {
    const { headline, text } = item(163).src
    expect(headline).toBe('新入社員、研修の最終週')
    expect(text).toContain('十二人の新入社員が、一か月あまりの研修で学んだことを、グループごとに発表しました')
    expect(all(163, '新入社員')).toHaveLength(3)
    expect(all(163, '新入社員').every((t) => t.reading === 'しんにゅうしゃいん' && t.dictId === '1362250')).toBe(true)
    expect(word(163, '一か月')).toMatchObject({ reading: 'いっかげつ', dictId: '1587410' })
    expect(word(163, 'あまり')).toMatchObject({ dictId: '1584930', sense: 5 })
    expect(word(163, 'ごと')).toMatchObject({ dictId: '1524640' })
    expect(word(163, '受け方')?.gloss).toBeDefined()
    expect(word(163, '渡し方')).toMatchObject({ reading: 'わたしかた' })
    expect(word(163, '渡し方')?.gloss).toBeDefined()
    expect(word(163, '本格的')).toMatchObject({ reading: 'ほんかくてき', dictId: '1522330', sense: 1 })
  })
  it('day 164: the clean-up district by district; 町内会 from 七時; 軍手; 百五十袋分 since Monday; wind; pins', () => {
    const { headline, text } = item(164).src
    expect(headline).toBe('川の清掃、子どもからお年寄りまで')
    expect(text).toContain('きょうも朝七時から、川沿いの土手に町内会の人たちが集まり')
    expect(text).toContain('軍手をしてゴミを拾いました')
    expect(text).toContain('風で飛ばされて川に入ったもの')
    expect(word(164, 'お年寄り')).toMatchObject({ reading: 'おとしより', dictId: '2859199' })
    expect(word(164, '町内会')).toMatchObject({ reading: 'ちょうないかい', dictId: '1776790' })
    expect(word(164, '八十代')).toMatchObject({ reading: 'はちじゅうだい', dictId: '2067810' })
    expect(word(164, '三日間')).toMatchObject({ reading: 'みっかかん', gloss: 'three days' })
    expect(word(164, 'ゴミ袋')).toMatchObject({ reading: 'ごみぶくろ', dictId: '2106370' })
    expect(word(164, '百五十袋分')?.reading).toBe('ひゃくごじゅうふくろぶん')
    expect(word(164, 'ごと')).toMatchObject({ dictId: '1524640' })
  })
  it('day 165: the first rain in a while, late tonight, gone by morning; pins', () => {
    const { headline, text } = item(165).src
    expect(headline).toBe('久しぶりの雨、今夜から')
    expect(text).toContain('昼過ぎから雲が広がり')
    expect(word(165, '遅く')).toMatchObject({ reading: 'おそく', dictId: '1421980' })
    expect(all(165, '見込み').every((t) => t.dictId === '1604480' && t.sense === 1)).toBe(true)
  })
  it('day 166: IT exam candidates up about 五割 in five years; online study groups; pins', () => {
    const { headline, text } = item(166).src
    expect(headline).toBe('ＩＴの資格試験、受験者が増加')
    expect(text).toContain('五年前と比べて、およそ五割増えた')
    expect(text).toContain('オンラインで集まって、一緒に勉強する会')
    expect(all(166, 'ＩＴ')).toHaveLength(2)
    expect(all(166, 'ＩＴ').every((t) => t.reading === 'あいてぃー' && t.dictId === '2278230')).toBe(true)
    expect(word(166, 'クラウド')).toMatchObject({ reading: 'くらうど', dictId: '1920050', sense: 2 })
    expect(word(166, '数年')).toMatchObject({ reading: 'すうねん', dictId: '1373230' })
    expect(word(166, '五割')).toMatchObject({ reading: 'ごわり', gloss: 'fifty per cent' })
    expect(word(166, 'すすめる')).toMatchObject({ dictId: '1595680', sense: 0 })
    expect(word(166, '一人')).toMatchObject({ reading: 'ひとり', dictId: '1576150', sense: 1 })
  })
  it('day 167: the 例大祭 at 駅の近くの神社; お神輿 at 十一時 with 太鼓; about 三十 屋台; fine both days; pins', () => {
    const { headline, text } = item(167).src
    expect(headline).toBe('初夏の祭り、各地で')
    expect(text).toContain('およそ三十の屋台が並びます')
    expect(text).toContain('天気は、二日とも晴れる見込みです')
    expect(word(167, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(167, '例大祭')).toMatchObject({ reading: 'れいたいさい', dictId: '2245490' })
    expect(word(167, '金魚すくい')).toMatchObject({ reading: 'きんぎょすくい', dictId: '2085860' })
    expect(word(167, '二日')).toMatchObject({ reading: 'ふつか', dictId: '1462900', sense: 1 })
    expect(word(167, 'お神輿')).toMatchObject({ reading: 'おみこし' })
    expect(word(167, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
    expect(word(167, '回る')).toMatchObject({ dictId: '1604300', sense: 2 })
  })
  it('day 168: clear and dry; 湿度 三十パーセント; duvets at the coin laundry; pins', () => {
    const { headline, text } = item(168).src
    expect(headline).toBe('晴れて、洗濯日和')
    expect(text).toContain('コインランドリーの大きな洗濯機を使う人も増えています')
    expect(all(168, '洗濯日和')).toHaveLength(2)
    expect(all(168, '洗濯日和').every((t) => t.reading === 'せんたくびより' && t.gloss !== undefined)).toBe(true)
    expect(word(168, '間')).toMatchObject({ reading: 'あいだ', dictId: '1215230', sense: 1 })
    expect(all(168, '洗濯機')).toHaveLength(2)
    expect(word(168, '洗濯機')).toMatchObject({ reading: 'せんたくき', dictId: '1390990' })
    expect(word(168, '一度に')).toMatchObject({ reading: 'いちどに', dictId: '1609210' })
    expect(word(168, '掛け布団')).toMatchObject({ reading: 'かけぶとん' })
  })
})
