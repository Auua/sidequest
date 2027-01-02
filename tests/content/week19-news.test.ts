// The week 19 news items (content/news/day127.yaml … day133.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市) on days 127–130 and 133; national on days 131–132 (she travels to the 実家): the
// health-check season (fasting from 九時 the night before), 入学式 on Tue 6 Apr (葉桜 beginning, many by the
// weekend), ヒノキ pollen after the スギ season (until early May), 花まつり on Thu 8 Apr (甘茶 at the temples),
// a sunny warm weekend nationwide (Sat 10 – Sun 11 Apr), the spring wedding season (hotels' weekends booked; sunny
// today), and 新茶 soon from the south (picking from the second half of this week; in the 市's shops from late April).
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [127, 128, 129, 130, 131, 132, 133]
const DATES: Record<number, [string, string, string]> = {
  127: ['2027-04-05', '月曜日', '百二十七日目'],
  128: ['2027-04-06', '火曜日', '百二十八日目'],
  129: ['2027-04-07', '水曜日', '百二十九日目'],
  130: ['2027-04-08', '木曜日', '百三十日目'],
  131: ['2027-04-09', '金曜日', '百三十一日目'],
  132: ['2027-04-10', '土曜日', '百三十二日目'],
  133: ['2027-04-11', '日曜日', '百三十三日目'],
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

describe.skipIf(!hasData)('week 19 news', () => {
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
  it('story ruling 1: 入学式 Tue 6 Apr with 葉桜 beginning, ヒノキ pollen, 花まつり Thu 8 Apr, the sunny weekend', () => {
    expect(item(128).src.text).toContain('入学式が行われました')
    expect(item(128).src.text).toContain('緑の葉が見え始めています')
    expect(item(129).src.text).toContain('ヒノキの花粉が飛び始めました')
    expect(item(130).src.text).toContain('きょう四月八日は')
    expect(item(131).src.text).toContain('あすとあさっては、高気圧に覆われて、全国的に晴れる見込みです')
    expect(item(132).src.text).toContain('きょうは全国的に晴れて')
  })
  it('day 127: the health-check season (April–June); nothing to eat from 九時 the night before; pins', () => {
    const { headline, text } = item(127).src
    expect(headline).toBe('健康診断の季節、前の晩の食事に注意')
    expect(text).toContain('四月から六月は、多くの会社で毎年の健康診断が行われる季節です')
    expect(text).toContain('前の日の夜九時ごろから、何も食べないでください')
    expect(all(127, '健康診断').every((t) => t.reading === 'けんこうしんだん' && t.dictId === '1256210')).toBe(true)
    expect(all(127, '前').every((t) => t.dictId === '1392580' && t.sense === 5)).toBe(true)
    expect(word(127, '会社員')).toMatchObject({ reading: 'かいしゃいん', dictId: '1198560' })
    expect(word(127, '九時')).toMatchObject({ reading: 'くじ', dictId: '2845349' })
    expect(word(127, '受け')).toMatchObject({ dictId: '1329590', sense: 4 })
    expect(word(127, 'すぎる')).toMatchObject({ dictId: '1195970', sense: 5 })
    expect(word(127, '出')).toMatchObject({ dictId: '1338240', sense: 4 })
  })
  it('day 128: 入学式 at the 市\'s elementary and junior high schools; the petals falling since the storm; pins', () => {
    const { headline, text } = item(128).src
    expect(headline).toBe('小学校と中学校で入学式　桜は葉桜に')
    expect(text).toContain('先週満開になった桜は、嵐の後、少しずつ散って')
    expect(text).toContain('週末には、葉桜になる所が多くなりそうです')
    expect(all(128, '入学式').every((t) => t.reading === 'にゅうがくしき' && t.dictId === '1465910')).toBe(true)
    expect(word(128, '一年生')).toMatchObject({ reading: 'いちねんせい', dictId: '1165580', sense: 0 })
    expect(word(128, '後')).toMatchObject({ reading: 'あと', dictId: '1269320', sense: 1 })
    expect(word(128, '式')).toMatchObject({ dictId: '1319060', sense: 1 })
    expect(word(128, '出')).toMatchObject({ dictId: '1338240', sense: 6 })
    expect(all(128, '葉桜')).toHaveLength(2)
  })
  it('day 129: スギ over, ヒノキ pollen until early May; eye drops, brush pollen off; pins', () => {
    const { headline, text } = item(129).src
    expect(headline).toBe('花粉、スギからヒノキへ')
    expect(text).toContain('これから五月の初めごろまで、ヒノキの花粉が多い日が続く見込みです')
    expect(text).toContain('目薬を使ってください')
    expect(word(129, '花粉症')).toMatchObject({ reading: 'かふんしょう', dictId: '1194900' })
    expect(word(129, 'シーズン')).toMatchObject({ dictId: '1059300', sense: 3 })
    expect(word(129, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(129, 'つい')).toMatchObject({ dictId: '1495740', sense: 0 })
    expect(word(129, '払っ')).toMatchObject({ dictId: '1501620', sense: 1 })
  })
  it('day 130: 花まつり today (四月八日), 甘茶 poured over the Buddha and given to children; pins', () => {
    const { headline, text } = item(130).src
    expect(headline).toBe('きょうは花まつり、お寺で甘茶')
    expect(text).toContain('ひしゃくで甘茶をかけて、手を合わせます')
    expect(all(130, '花まつり').every((t) => t.reading === 'はなまつり' && t.dictId === '1600970')).toBe(true)
    expect(all(130, '花まつり')).toHaveLength(2)
    expect(word(130, '八日')).toMatchObject({ reading: 'ようか', dictId: '1476920', sense: 0 })
    expect(word(130, '誕生日')).toMatchObject({ reading: 'たんじょうび', dictId: '1419110' })
    expect(all(130, '甘茶').every((t) => t.dictId === '1790080' && t.sense === 1)).toBe(true)
    expect(word(130, 'かけ')).toMatchObject({ dictId: '1207610', sense: 5 })
    expect(word(130, '合わせ')).toMatchObject({ dictId: '1284480', sense: 2 })
    expect(word(130, '方')).toMatchObject({ reading: 'かた', dictId: '1516925', sense: 1 })
  })
  it('day 131: sunny and warm nationwide tomorrow and the day after; 見ごろ in the north; ヒノキ pollen; pins', () => {
    const { headline, text } = item(131).src
    expect(headline).toBe('週末は全国的に晴れ、暖かく')
    expect(text).toContain('昼間は五月ごろの暖かさになる所が多いでしょう')
    expect(text).toContain('北の地方では、桜がちょうど見ごろになる所もあり')
    expect(all(131, '全国的')).toHaveLength(2)
    expect(all(131, '全国的').every((t) => t.reading === 'ぜんこくてき' && t.dictId === '1395220')).toBe(true)
    expect(word(131, '見ごろ')).toMatchObject({ reading: 'みごろ', dictId: '1259590' })
    expect(word(131, '花粉症')).toMatchObject({ reading: 'かふんしょう', dictId: '1194900' })
    expect(word(131, '一枚')).toMatchObject({ reading: 'いちまい', dictId: '1166710' })
    expect(word(131, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(131, 'ただ')).toMatchObject({ dictId: '1538900', sense: 4 })
  })
  it('day 132: the spring wedding season (April–May), hotels\' weekends almost fully booked, small weddings; pins', () => {
    const { headline, text } = item(132).src
    expect(headline).toBe('春の結婚式シーズン、ホテルの週末は予約でいっぱい')
    expect(text).toContain('週末の予約がほとんどいっぱいになっています')
    expect(text).toContain('家族や親しい友人だけを招く、小さな結婚式も人気です')
    expect(text).not.toContain('さくら坂')
    expect(word(132, '全国的')).toMatchObject({ reading: 'ぜんこくてき', dictId: '1395220' })
    expect(word(132, 'シーズン')).toMatchObject({ dictId: '1059300', sense: 3 })
    expect(all(132, 'いっぱい').every((t) => t.dictId === '1165670' && t.sense === 2)).toBe(true)
    expect(word(132, '挙げる')).toMatchObject({ dictId: '2864818', sense: 4 })
    expect(word(132, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 133: 新茶 soon: picking in the south from the second half of this week, in the 市\'s shops from late April; pins', () => {
    const { headline, text } = item(133).src
    expect(headline).toBe('新茶の季節、南の産地から')
    expect(text).toContain('今週の後半から、今年最初の新茶の摘み取りが始まる見込みです')
    expect(text).toContain('四月の終わりごろから新茶が並ぶ予定です')
    expect(word(133, '摘み取り')).toMatchObject({ reading: 'つみとり', dictId: '2852060' })
    expect(word(133, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(all(133, 'の').find((t) => t.content)).toMatchObject({ dictId: '1469800', sense: 1 })
    expect(word(133, '終わり')?.dictId).toBe('1589590')
  })
})
