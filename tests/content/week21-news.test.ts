// The week 21 news items (content/news/day141.yaml … day147.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): more people cycling to work and school since April (the 市 adds 二百台分 of bicycle
// parking east of the station; ¥150 a day, ¥1,800 a month; the 交通安全運動 until Fri 23 Apr), this year's 新茶 in the
// 市's shops a little early, rain on Wed 21 Apr morning (slippery roads, no umbrella-riding, raincoat or push), the
// 市立図書館's spring reading week Thu 22 – Wed 28 Apr (紙芝居 Sat/Sun 十一時, a book swap, 十五冊), 五月病 after
// Golden Week, the 駅前の商店街's 春まつり Sat 24 – Sun 25 Apr (a raffle), and 新緑 on the hills (ticks and sun).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [141, 142, 143, 144, 145, 146, 147]
const DATES: Record<number, [string, string, string]> = {
  141: ['2027-04-19', '月曜日', '百四十一日目'],
  142: ['2027-04-20', '火曜日', '百四十二日目'],
  143: ['2027-04-21', '水曜日', '百四十三日目'],
  144: ['2027-04-22', '木曜日', '百四十四日目'],
  145: ['2027-04-23', '金曜日', '百四十五日目'],
  146: ['2027-04-24', '土曜日', '百四十六日目'],
  147: ['2027-04-25', '日曜日', '百四十七日目'],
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

describe.skipIf(!hasData)('week 21 news', () => {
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
  it('story rulings: the 駐輪場 fees (day 143 commute), rain on Wed morning, the weekend fair and clear skies', () => {
    expect(item(141).src.text).toContain('料金は今までと同じで、一日百五十円、一か月千八百円です')
    expect(item(141).src.text).toContain('春の交通安全運動は、今週の金曜日まで続きます')
    expect(item(143).src.text).toContain('きょうは朝から雨が降っていて、昼ごろまで続く見込みです')
    expect(item(143).src.text).toContain('傘をさしながら自転車に乗ることは、ルールで禁止されています')
    expect(item(146).src.text).toContain('きょうとあすの二日間、駅前の商店街で春まつりが開かれます')
    expect(item(146).src.text).toContain('あすも、よく晴れて暖かくなりそうです')
    expect(item(147).src.text).toContain('きょうも朝からよく晴れて')
  })
  it('day 141: more cyclists; 二百台分 more parking east of the station; fees; pins', () => {
    const { headline, text } = item(141).src
    expect(headline).toBe('自転車で通う人が増えて、駅前の駐輪場を広げる')
    expect(text).toContain('駅の東側に二百台分の場所を新しく作ります')
    expect(word(141, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260' })
    expect(word(141, '一か月')).toMatchObject({ reading: 'いっかげつ', dictId: '1587410' })
    expect(word(141, '千八百円')).toMatchObject({ reading: 'せんはっぴゃくえん', gloss: '1,800 yen' })
    expect(words(141).some((t) => t.surface === '日' && t.reading === 'にち')).toBe(false)
    expect(word(141, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 2 })
    expect(word(141, '台')).toMatchObject({ dictId: '1412560', sense: 3 })
    expect(word(141, '分')).toMatchObject({ dictId: '1502860', sense: 1 })
    expect(word(141, '止め')).toMatchObject({ dictId: '1310670', sense: 1 })
    expect(word(141, '運動')).toMatchObject({ dictId: '1172910', sense: 1 })
  })
  it('day 142: this year\'s 新茶 in the 市\'s shops, a little early; tasting at the station-front tea shop; pins', () => {
    const { headline, text } = item(142).src
    expect(headline).toBe('今年の新茶、市内の店に並ぶ')
    expect(text).toContain('予定より少し早く店に届きました')
    expect(text).toContain('ペットボトルの新茶も、コンビニなどで売られています')
    expect(all(142, '早く')).toHaveLength(2)
    expect(all(142, '早く').every((t) => t.dictId === '1404975' && t.sense === 1)).toBe(true)
    expect(word(142, '入れ')).toMatchObject({ dictId: '1465610', sense: 6 })
    expect(word(142, '摘み取り')?.dictId).toBe('1581990')
  })
  it('day 143: morning rain; brake early; no umbrella; raincoat or push; pins', () => {
    const { headline, text } = item(143).src
    expect(headline).toBe('朝から雨、自転車は滑りやすく')
    expect(text).toContain('レインコートを着て乗るか、自転車を降りて、押しながら歩きましょう')
    expect(word(143, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(143, 'かけ')).toMatchObject({ dictId: '1207610', sense: 6 })
    expect(word(143, '走り')).toMatchObject({ dictId: '1402540', sense: 1 })
    expect(word(143, 'さし')).toMatchObject({ dictId: '1291330', sense: 5 })
    expect(word(143, '降り')).toMatchObject({ dictId: '1589500', sense: 1 })
    expect(word(143, '押し')).toMatchObject({ base: '押す' })
    expect(word(143, '出')).toMatchObject({ dictId: '1338240', sense: 4 })
  })
  it('day 144: the reading week until next Wednesday; 紙芝居 at the weekend; book swap; 十冊 → 十五冊; pins', () => {
    const { headline, text } = item(144).src
    expect(headline).toBe('市立図書館で春の読書週間、紙芝居や本の交換も')
    expect(text).toContain('きょうから来週の水曜日まで、春の読書週間が行われています')
    expect(text).toContain('土曜日と日曜日の午前十一時からは、子ども向けの紙芝居の会があります')
    expect(word(144, '期間中')).toMatchObject({ reading: 'きかんちゅう', dictId: '2168430' })
    expect(word(144, '一度')).toMatchObject({ reading: 'いちど', dictId: '1576250' })
    expect(word(144, '十冊')).toMatchObject({ reading: 'じゅっさつ' })
    expect(word(144, '一冊')).toMatchObject({ reading: 'いっさつ', dictId: '1162680' })
    expect(word(144, '手')).toMatchObject({ reading: 'て' })
    expect(word(144, 'ほか')).toMatchObject({ dictId: '1203260', sense: 1 })
    expect(word(144, 'られる')).toMatchObject({ dictId: '2568000', sense: 1 })
    expect(word(144, 'み')).toMatchObject({ dictId: '1259290', sense: 4 })
  })
  it('day 145: 五月病 after the holiday; keep sleep times; talk to someone; pins', () => {
    const { headline, text } = item(145).src
    expect(headline).toBe('連休の後の「五月病」に注意')
    expect(text).toContain('起きる時間と寝る時間をあまり変えないことが大切だそうです')
    expect(all(145, '五月病')).toHaveLength(2)
    expect(all(145, '五月病').every((t) => t.reading === 'ごがつびょう' && t.dictId === '1693080')).toBe(true)
    expect(all(145, '後').every((t) => t.reading === 'あと' && t.dictId === '1269320' && t.sense === 1)).toBe(true)
    expect(word(145, '連休中')).toMatchObject({ reading: 'れんきゅうちゅう' })
    expect(word(145, '一人')).toMatchObject({ reading: 'ひとり', dictId: '1576150', sense: 3 })
    expect(word(145, '眠れ')).toMatchObject({ base: '眠る', dictId: '1529390' })
    expect(word(145, '入っ')).toMatchObject({ dictId: '1465590', sense: 1 })
    expect(word(145, 'あまり')).toMatchObject({ dictId: '1584930', sense: 1 })
    expect(word(145, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 146: the 商店街\'s 春まつり; about forty shops; a raffle ticket per ¥1,000; pins', () => {
    const { headline, text } = item(146).src
    expect(headline).toBe('駅前の商店街で春まつり、福引きも')
    expect(text).toContain('千円の買い物ごとに、福引きの券が一枚もらえて')
    expect(all(146, '商店街')).toHaveLength(5)
    expect(all(146, '商店街').every((t) => t.reading === 'しょうてんがい' && t.dictId === '1347190')).toBe(true)
    expect(all(146, 'まつり')).toHaveLength(2)
    expect(all(146, 'まつり').every((t) => t.dictId === '1604130')).toBe(true)
    expect(word(146, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(146, '一枚')).toMatchObject({ reading: 'いちまい', dictId: '1166710' })
    expect(word(146, 'ごと')?.dictId).toBe('1524640')
    expect(word(146, 'およそ')?.dictId).toBe('1523450')
    expect(word(146, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 147: 新緑 on the hills; the 新緑ウォーク; ticks, long sleeves; sun, hat, water; pins', () => {
    const { headline, text } = item(147).src
    expect(headline).toBe('新緑の山へ、虫と日差しに気をつけて')
    expect(text).toContain('草の中にマダニがいることがあるので、長そでと長ズボンで歩くと安心です')
    expect(word(147, '気をつけ')).toMatchObject({ reading: 'きをつけ', base: '気をつける', dictId: '1591990' })
    expect(word(147, '長ズボン')).toMatchObject({ reading: 'ながずぼん', dictId: '2117860' })
    expect(word(147, 'いる')?.dictId).toBe('1577980')
    expect(word(147, '終わり')?.dictId).toBe('1589590')
    expect(word(147, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
})
