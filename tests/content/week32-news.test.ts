// The week 32 news items (content/news/day218.yaml … day224.yaml) and day files, compiled with the real dictionary.
// The 市's 消防: 三十八人 taken to hospital with heatstroke last week (over twice the week before; over half aged
// 六十五 and over, many at home), the 駅前の商店街's 七夕まつり from today to tomorrow night (about ten 笹, 短冊 anyone
// can write, 夜店 五時–九時), 七夕 cloudy tonight (ベガ and アルタイル, once a year), pool and river safety before the
// summer holidays (children never alone; rivers after rain), the summer bonus paid today at many companies (a
// ボーナスセール in the 商店街, 二割–三割 off 夏物), a 梅雨の中休み (三十二度, 洗濯日和; cloudy tomorrow, rain from
// Monday), and the 花火大会 preparations at the 河川敷 (Sat 24 July, 七時半, about an hour; 有料席; roads closed 五時–十時).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [218, 219, 220, 221, 222, 223, 224]
const DATES: Record<number, [string, string, string]> = {
  218: ['2027-07-05', '月曜日', '二百十八日目'],
  219: ['2027-07-06', '火曜日', '二百十九日目'],
  220: ['2027-07-07', '水曜日', '二百二十日目'],
  221: ['2027-07-08', '木曜日', '二百二十一日目'],
  222: ['2027-07-09', '金曜日', '二百二十二日目'],
  223: ['2027-07-10', '土曜日', '二百二十三日目'],
  224: ['2027-07-11', '日曜日', '二百二十四日目'],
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
const reading = (day: number) => words(day).map((t) => t.reading).join('')

describe.skipIf(!hasData)('week 32 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored, has a review state and names no real city', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜|仙台|名古屋/u)
    expect(src.source).toBe('authored')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('names no shop, no person, no client and no quest detail (quests own those)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toMatch(
      /山口|藤井|葵|佐藤|中島|美和|陽太|井上|高橋|鈴木|部長|森|松田|蓮|ハルト|中村|まるや|さくら台|大川|商事|本配属|梅酒|かき氷|和菓子屋|名刺|古紙|提案|明細|ミニトマト|バジル|フィルター|本屋|ずんだ|かまぼこ|新幹線|浴衣|駅員/u,
    )
  })
  it('never says 降り (kuromoji reads it おり)', () => {
    const text = DAYS.map((d) => item(d).src.headline + item(d).src.text).join('')
    expect(text).not.toContain('降り')
  })
  it('day 218: the 市 消防: 三十八人 taken to hospital with heatstroke last week, over twice the week before', () => {
    const { headline, text } = item(218).src
    expect(headline).toBe('熱中症の救急搬送、増える')
    expect(text).toContain('熱中症で救急車で病院に運ばれた人は三十八人で、その前の週の二倍以上になりました')
    expect(text).toContain('半分以上は六十五歳以上のお年寄りで、家の中で具合が悪くなった人も多かった')
    expect(text).toContain('のどがかわく前に水分をとること')
    expect(word(218, '一人')).toMatchObject({ reading: 'ひとり' })
  })
  it('day 219: the 駅前の商店街 七夕まつり, Tue 6 – Wed 7 July; about ten 笹; 短冊 for anyone; 夜店 五時–九時', () => {
    const { headline, text } = item(219).src
    expect(headline).toBe('商店街の七夕まつり、あすまで')
    expect(text).toContain('駅前の商店街で、きょうから「七夕まつり」が開かれています')
    expect(text).toContain('大きな笹が十本ほど立てられ')
    expect(text).toContain('だれでも願い事を書いて、笹につるすことができます')
    expect(text).toContain('夕方五時から夜九時までは、通りに夜店が並び')
    expect(text).toContain('あすの七夕の夜まで続きます')
    expect(word(219, '十本')).toMatchObject({ reading: 'じゅっぽん' })
    expect(word(219, '九時')).toMatchObject({ reading: 'くじ' })
    expect(reading(219)).toContain('たんざく')
  })
  it('day 220: 七夕 on Wed 7 July, cloudy tonight, the stars hard to see; ベガ and アルタイル, once a year', () => {
    const { headline, text } = item(220).src
    expect(headline).toBe('七夕、夜は雲の予報')
    expect(text).toContain('きょう七月七日は七夕です')
    expect(text).toContain('市内は夜もくもりの見込みで、星を見るのは難しそうです')
    expect(text).toContain('織姫星のベガと彦星のアルタイル')
    expect(text).toContain('一年に一度、七夕の夜にだけ会うことができます')
    expect(word(220, '七日')).toMatchObject({ reading: 'なのか' })
    expect(word(220, '二人')).toMatchObject({ reading: 'ふたり' })
    expect(reading(220)).toContain('あまのがわ')
  })
  it('day 221: pool and river safety before the summer holidays; children never alone; rivers after rain', () => {
    const { headline, text } = item(221).src
    expect(headline).toBe('プールや川の事故を防ごう')
    expect(text).toContain('市の消防と警察は、プールや川での事故に注意するよう呼びかけています')
    expect(text).toContain('子どもだけでプールや川に行かないことと、大人が子どもから目を離さないことが大切です')
    expect(text).toContain('雨の後の川は')
    expect(word(221, '後')).toMatchObject({ reading: 'あと' })
    expect(word(221, '十件')).toMatchObject({ reading: 'じゅっけん' })
  })
  it('day 222: the summer bonus paid today (Fri 9 July) at many companies; a sale in the 商店街, 夏物 二割–三割 off', () => {
    const { headline, text } = item(222).src
    expect(headline).toBe('夏のボーナス、きょう支給の会社も')
    expect(text).toContain('金曜日のきょう、夏のボーナスを支給する会社も多くあります')
    expect(text).toContain('「夏のボーナスセール」を始めた店もあります')
    expect(text).toContain('夏物が二割から三割安くなっています')
    expect(word(222, '後')).toMatchObject({ reading: 'あと' })
  })
  it('day 223: a 梅雨の中休み on Sat 10 July, 三十二度, 洗濯日和; cloudy tomorrow, rain again from Monday', () => {
    const { headline, text } = item(223).src
    expect(headline).toBe('梅雨の中休み、洗濯日和')
    expect(text).toContain('きょうは梅雨の中休みとなり、朝から青空が広がっています')
    expect(text).toContain('市内の最高気温は三十二度の予想で')
    expect(text).toContain('あすはくもりで蒸し暑く、月曜日からは、また雨の日が続く見込みです')
    expect(all(223, '洗濯物').every((t) => t.reading === 'せんたくもの')).toBe(true)
    expect(reading(223)).toContain('せんたくびより')
  })
  it('day 224: the 花火大会 on Sat 24 July at the 河川敷, from 七時半 for about an hour; 有料席; roads closed 五時–十時', () => {
    const { headline, text } = item(224).src
    expect(headline).toBe('花火大会の準備、進む')
    expect(text).toContain('今月二十四日の土曜日に行われる花火大会に向けて、川の河川敷で準備が進んでいます')
    expect(text).toContain('花火は夜七時半から一時間ほどで')
    expect(text).toContain('土手の下に有料席を作る作業も始まりました')
    expect(text).toContain('夕方五時から夜十時まで、河川敷の近くの道を車で通ることはできません')
    expect(word(224, '二十四日')).toMatchObject({ reading: 'にじゅうよっか' })
    expect(reading(224)).toContain('かせんじき')
  })
})
