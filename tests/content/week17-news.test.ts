// The week 17 news items (content/news/day113.yaml … day119.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): the 振替休日 ends the spring 三連休 (busy roads home; more evening trains), the 開花 expected
// as early as tomorrow (no flower open on the 標本木 yet), the 開花 today (six flowers this morning, two days earlier than
// an average year, 満開 about 四月一日), 中央公園's ちょうちん from tonight until 四月十一日 (夕方六時–夜十時; the rules),
// the 市役所's counters crowded at 年度末 (book online; closed at weekends), all-day rain (strong wind in the evening;
// a few petals fall, 満開 next week), and a sunny Sunday (中央公園 and the river path, the detour, busy; rubbish home).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [113, 114, 115, 116, 117, 118, 119]
const DATES: Record<number, [string, string, string]> = {
  113: ['2027-03-22', '月曜日', '百十三日目'],
  114: ['2027-03-23', '火曜日', '百十四日目'],
  115: ['2027-03-24', '水曜日', '百十五日目'],
  116: ['2027-03-25', '木曜日', '百十六日目'],
  117: ['2027-03-26', '金曜日', '百十七日目'],
  118: ['2027-03-27', '土曜日', '百十八日目'],
  119: ['2027-03-28', '日曜日', '百十九日目'],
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

describe.skipIf(!hasData)('week 17 news', () => {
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
    expect(src.headline + src.text).not.toMatch(/[一-龯]+[市県都府]の|東京|大阪|横浜/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('days 113–118: no cherry flower is open before 24 Mar, and the rain does not end the season (story ruling 1)', () => {
    expect(item(113).src.text).not.toMatch(/桜|開花/u)
    expect(item(114).src.text).toContain('咲いている花はまだありませんでした')
    expect(item(118).src.text).toContain('つぼみはまだたくさん残っています')
    expect(item(118).src.text).toContain('満開は来週になる見込みで、花見の季節はこれからです')
  })
  it('day 113: the 振替休日 (春分の日 fell on Sunday) ends the 三連休; busy expressways home; more evening trains; pins', () => {
    const { headline, text } = item(113).src
    expect(headline).toBe('振替休日、行楽地の帰り道が混雑')
    expect(text).toContain('きのうの春分の日が日曜日だったので、きょうは振替休日です')
    expect(text).toContain('春の三連休も終わりです')
    expect(text).toContain('高速道路が混雑する見込み')
    expect(text).toContain('夕方の帰りの電車を増やす')
    expect(all(113, '振替休日').every((t) => t.reading === 'ふりかえきゅうじつ' && t.dictId === '1834400' && t.sense === 0)).toBe(true)
    expect(word(113, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(113, '一日中')).toMatchObject({ reading: 'いちにちじゅう', dictId: '1165500' })
    expect(word(113, '高速道路')).toMatchObject({ reading: 'こうそくどうろ', dictId: '1283720' })
    expect(word(113, '終わり')?.dictId).toBe('1589590')
    expect(word(113, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(113, 'よう')).toMatchObject({ dictId: '1605840', sense: 3 })
  })
  it('day 114: the 標本木 not open yet this morning; 開花 as early as tomorrow, two days earlier than average; pins', () => {
    const { headline, text } = item(114).src
    expect(headline).toBe('桜の開花、あすにも')
    expect(text).toContain('早ければあすにも開花を発表する見込みです')
    expect(text).toContain('平年より二日早く')
    expect(all(114, '標本木').every((t) => t.reading === 'ひょうほんぼく')).toBe(true)
    expect(word(114, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 0 })
    expect(word(114, '平年')).toMatchObject({ dictId: '1507740', sense: 1 })
    expect(word(114, '二日')).toMatchObject({ reading: 'ふつか', dictId: '1462900', sense: 1 })
    expect(word(114, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 115: the 開花 announced today (six flowers on the 標本木 this morning); two days early; 満開 about 四月一日; pins', () => {
    const { headline, text } = item(115).src
    expect(headline).toBe('桜が開花、平年より二日早く')
    expect(text).toContain('気象台は、きょう、市内で桜が開花したと発表しました')
    expect(text).toContain('けさ、気象台の職員が標本木を調べたところ、花が六つ咲いていた')
    expect(text).toContain('満開は、一週間ほど後の、四月一日ごろになる見込みです')
    expect(text).not.toContain('去年') // canon days 100/105: last year's comparison is muddled; leave it out
    expect(all(115, '二日').every((t) => t.reading === 'ふつか' && t.dictId === '1462900' && t.sense === 1)).toBe(true)
    expect(all(115, '平年').every((t) => t.dictId === '1507740' && t.sense === 1)).toBe(true)
    expect(word(115, 'ところ')).toMatchObject({ dictId: '1343100', sense: 8 })
    expect(word(115, '一週間')).toMatchObject({ reading: 'いっしゅうかん', dictId: '1163270' })
    expect(word(115, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
  })
  it('day 116: 中央公園\'s ちょうちん from tonight until 四月十一日, 夕方六時 to 夜十時; few flowers yet; the rules; pins', () => {
    const { headline, text } = item(116).src
    expect(headline).toBe('中央公園で夜桜のライトアップ始まる')
    expect(text).toContain('きょうから夜桜のライトアップが始まります')
    expect(text).toContain('毎晩、夕方六時から夜十時まで明かりがつきます')
    expect(text).toContain('四月十一日までの予定です')
    expect(text).toContain('桜はきのう開花したばかりで、咲いている花はまだ少し')
    expect(text).toContain('場所取りは当日の朝六時から')
    expect(text).toContain('ゴミは必ず持ち帰る')
    expect(word(116, 'ちょうちん')).toMatchObject({ reading: 'ちょうちん', dictId: '1436450', sense: 0 })
    expect(word(116, '十一日')).toMatchObject({ reading: 'じゅういちにち', dictId: '2723090', sense: 0 })
    expect(word(116, '場所取り')).toMatchObject({ reading: 'ばしょとり', dictId: '2838793' })
  })
  it('day 117: the 市役所\'s counters crowded at 年度末 (moves, マイナンバーカード); nearly two hours\' wait; book online; pins', () => {
    const { headline, text } = item(117).src
    expect(headline).toBe('年度末、市役所の窓口が混雑')
    expect(text).toContain('引っ越しやマイナンバーカードの手続きなどで混雑しています')
    expect(text).toContain('午後に二時間近く待つ人もいました')
    expect(text).toContain('インターネットで窓口の予約をすれば')
    expect(text).toContain('土曜日と日曜日は窓口が休み')
    expect(word(117, 'マイナンバーカード')?.dictId).toBe('2837237')
    expect(word(117, '担当者')).toMatchObject({ reading: 'たんとうしゃ', dictId: '1418180' })
    expect(all(117, 'い').every((t) => t.dictId === '1577980')).toBe(true) // いる, not 要る
    expect(word(117, 'あまり')).toMatchObject({ dictId: '1584930', sense: 1 })
  })
  it('day 118: rain all day, strong wind in the evening (ため: cause); a few petals fall; pins', () => {
    const { headline, text } = item(118).src
    expect(headline).toContain('春の雨')
    expect(text).toContain('朝から夜まで一日中雨が降る予報です')
    expect(text).toContain('強い風のため、電車が遅れることもありそうです')
    expect(text).toContain('雨のため、川沿いの道などは滑りやすくなっている')
    expect(all(118, '雨').every((t) => t.reading === 'あめ')).toBe(true)
    expect(all(118, '一日中').every((t) => t.reading === 'いちにちじゅう')).toBe(true)
    expect(all(118, 'ため').every((t) => t.dictId === '1157080' && t.sense === 2)).toBe(true)
    expect(word(118, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 119: sunny again; 中央公園 and the river path (the works detour) busy; rubbish home; 満開 late next week; pins', () => {
    const { headline, text } = item(119).src
    expect(headline).toBe('桜の名所、週末の人出')
    expect(text).toContain('きのうの雨がやんで、きょうは朝から晴れています')
    expect(text).toContain('川沿いの道は、駅前の工事の迂回路にもなっている')
    expect(text).toContain('ゴミは必ず持ち帰ってください')
    expect(text).toContain('満開は、来週の後半になる見込みです')
    expect(word(119, '人出')).toMatchObject({ reading: 'ひとで', dictId: '1368110' })
    expect(word(119, '迂回路')).toMatchObject({ reading: 'うかいろ', dictId: '1930480' })
    expect(word(119, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
})
