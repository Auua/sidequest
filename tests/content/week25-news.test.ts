// The week 25 news items (content/news/day169.yaml … day175.yaml) and day files, compiled with the real dictionary.
// 梅雨入り (earlier than usual, end of May; sudden showers this week), カビ (換気扇 and an open window after a bath),
// 傘の忘れ物 (over 千本 a month at the 市's stations; mostly ビニール傘), a taxi company's new service for older people,
// 週末、晴れ間 (Saturday sun, 二十八度; Sunday rain only late at night), ホタル by the 土手 (七時半〜九時; no lights,
// no catching), and 衣替え (from Tuesday 1 June; 防虫剤).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [169, 170, 171, 172, 173, 174, 175]
const DATES: Record<number, [string, string, string]> = {
  169: ['2027-05-17', '月曜日', '百六十九日目'],
  170: ['2027-05-18', '火曜日', '百七十日目'],
  171: ['2027-05-19', '水曜日', '百七十一日目'],
  172: ['2027-05-20', '木曜日', '百七十二日目'],
  173: ['2027-05-21', '金曜日', '百七十三日目'],
  174: ['2027-05-22', '土曜日', '百七十四日目'],
  175: ['2027-05-23', '日曜日', '百七十五日目'],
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

describe.skipIf(!hasData)('week 25 news', () => {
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
  it('story rulings: 梅雨 earlier than usual, showers this week; dry Saturday; fireflies 七時半〜九時; 衣替え on 1 June', () => {
    expect(item(169).src.text).toContain('今年の梅雨入りは平年より早く、今月の終わりごろになる見込みです')
    expect(item(169).src.text).toContain('急に雨が降ることがある')
    expect(item(173).src.text).toContain('あすの土曜日は朝から日が差し')
    expect(item(173).src.text).toContain('雨が降り出すのは夜遅くになる見込みです')
    expect(item(174).src.text).toContain('夜七時半ごろから九時ごろまで')
    expect(item(175).src.text).toContain('来週の火曜日、六月一日から')
  })
  it('day 169: 梅雨入り earlier than usual; 折りたたみ傘; humid late in the week; pins', () => {
    const { headline, text } = item(169).src
    expect(headline).toBe('梅雨入り、平年より早い見込み')
    expect(text).toContain('折りたたみ傘を持っていくと安心です')
    expect(all(169, '梅雨入り')).toHaveLength(2)
    expect(all(169, '梅雨入り').every((t) => t.reading === 'つゆいり')).toBe(true)
    expect(word(169, '早い')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(word(169, '早く')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(all(169, '見込み').every((t) => t.dictId === '1604480' && t.sense === 1)).toBe(true)
  })
  it('day 170: mould season; 換気扇 and an open window after a bath; pins', () => {
    const { headline, text } = item(170).src
    expect(headline).toBe('カビに注意')
    expect(text).toContain('換気扇を回して、窓を開けておくだけでも、カビを防ぐことができる')
    expect(word(170, 'お風呂場')).toMatchObject({ reading: 'おふろば', dictId: '1500140' })
    expect(word(170, '換気扇')).toMatchObject({ reading: 'かんきせん' })
    expect(word(170, '回し')).toMatchObject({ dictId: '1199350', sense: 4 })
  })
  it('day 171: lost umbrellas pass 千本 a month; tell the train, time, colour and features; pins', () => {
    const { headline, text } = item(171).src
    expect(headline).toBe('傘の忘れ物、駅で増える')
    expect(text).toContain('駅の忘れ物センターに届く傘は、多い月には千本を超える')
    expect(text).toContain('乗った電車と時間、傘の色や特徴を伝える')
    expect(all(171, '忘れ物')).toHaveLength(3)
    expect(word(171, '千本')).toMatchObject({ reading: 'せんぼん' })
    expect(word(171, '千本')?.gloss).toBeDefined()
    expect(word(171, '取り')).toMatchObject({ dictId: '1326980', sense: 0 })
  })
  it('day 172: a taxi company service for older people from next month; fixed fare; driver carries bags; pins', () => {
    const { headline, text } = item(172).src
    expect(headline).toBe('地元企業、新サービス')
    expect(text).toContain('市内のタクシー会社が、来月から、お年寄り向けの新しいサービスを始めます')
    expect(text).not.toMatch(/大川|順番待ち|キャンセル/u)
    expect(word(172, 'お年寄り')).toMatchObject({ reading: 'おとしより', dictId: '2859199' })
    expect(word(172, '運転手')).toMatchObject({ reading: 'うんてんしゅ', dictId: '1172870' })
    expect(word(172, '送っ')).toMatchObject({ dictId: '1402730', sense: 1 })
    expect(word(172, '声')).toMatchObject({ dictId: '1380440', sense: 2 })
    expect(word(172, '足')).toMatchObject({ dictId: '1404630', sense: 5 })
  })
  it('day 173: sunny spells this weekend; 二十八度 on Saturday; laundry; pins', () => {
    const { headline, text } = item(173).src
    expect(headline).toBe('週末、晴れ間')
    expect(text).toContain('気温は二十八度ぐらいまで上がる')
    expect(all(173, '晴れ間')).toHaveLength(2)
    expect(word(173, '一週間')).toMatchObject({ reading: 'いっしゅうかん', dictId: '1163270' })
    expect(word(173, '二十八度')).toMatchObject({ reading: 'にじゅうはちど', gloss: 'twenty-eight degrees' })
    expect(word(173, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(173, '日')).toMatchObject({ reading: 'ひ', dictId: '1463770', sense: 1 })
    expect(word(173, '差し')).toMatchObject({ dictId: '1291330', sense: 0 })
    expect(word(173, '遅く')).toMatchObject({ reading: 'おそく', dictId: '1421980' })
  })
  it('day 174: fireflies near the 土手; 七時半〜九時; no lights, no catching; pins', () => {
    const { headline, text } = item(174).src
    expect(headline).toBe('ホタルが見ごろ')
    expect(text).toContain('川の土手の近くで')
    expect(text).toContain('ライトで照らさないことと、ホタルを捕まえないこと')
    expect(all(174, '見ごろ')).toHaveLength(2)
    expect(all(174, '見ごろ').every((t) => t.reading === 'みごろ' && t.dictId === '1259590')).toBe(true)
    expect(word(174, '七時半')).toMatchObject({ reading: 'しちじはん', gloss: 'half past seven' })
    expect(word(174, '九時')).toMatchObject({ reading: 'くじ' })
    expect(word(174, '懐中電灯')).toMatchObject({ reading: 'かいちゅうでんとう', dictId: '1200600' })
    expect(word(174, 'スマートフォン')).toMatchObject({ dictId: '2304550' })
    expect(word(174, '迎え')).toMatchObject({ dictId: '1253190', sense: 3 })
    expect(all(174, '会').every((t) => t.dictId === '1198170' && t.sense === 1)).toBe(true)
  })
  it('day 175: 衣替え from Tuesday 1 June; wash and dry, 防虫剤; air the closets; pins', () => {
    const { headline, text } = item(175).src
    expect(headline).toBe('衣替え、来週から')
    expect(text).toContain('防虫剤を一緒に入れておく')
    expect(all(175, '衣替え').every((t) => t.reading === 'ころもがえ')).toBe(true)
    expect(word(175, '六月一日')).toMatchObject({ reading: 'ろくがつついたち', gloss: 'the first of June' })
    expect(word(175, '防虫剤')).toMatchObject({ reading: 'ぼうちゅうざい', dictId: '1520520' })
    expect(word(175, '間')).toMatchObject({ reading: 'あいだ', dictId: '1215230', sense: 1 })
  })
})
