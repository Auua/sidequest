// The week 13 news items (content/news/day85.yaml … day91.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市): cedar pollen peaking from this week to mid-March (masks, wash hands and face, laundry
// indoors), 天皇誕生日 on Tue 23 Feb (a holiday; the デパート and cinema open; rain from the evening), graduation
// season (the 駅前の花屋 busy with bouquets), the spring traffic-safety week Mon 1 – Sun 7 Mar, a university's
// graduation in はかま, the 春の嵐 on Sat 27 Feb (trains delayed in the morning, calm by midday), moving season and 粗大ごみ.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [85, 86, 87, 88, 89, 90, 91]
const DATES: Record<number, [string, string, string]> = {
  85: ['2027-02-22', '月曜日', '八十五日目'],
  86: ['2027-02-23', '火曜日', '八十六日目'],
  87: ['2027-02-24', '水曜日', '八十七日目'],
  88: ['2027-02-25', '木曜日', '八十八日目'],
  89: ['2027-02-26', '金曜日', '八十九日目'],
  90: ['2027-02-27', '土曜日', '九十日目'],
  91: ['2027-02-28', '日曜日', '九十一日目'],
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

describe.skipIf(!hasData)('week 13 news', () => {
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
  it('day 85: pollen peak from this week to mid-March; masks and glasses, wash hands and face, laundry indoors; pins', () => {
    const { headline, text } = item(85).src
    expect(headline).toBe('花粉、今週からピークに')
    expect(text).toContain('スギの花粉は、今週からピークに入る見込み')
    expect(text).toContain('三月の半ばごろまで続きます')
    expect(text).toContain('マスクやめがねをつけましょう')
    expect(text).toContain('手と顔を洗ってください')
    expect(text).toContain('部屋の中に干したほうがいい')
    expect(word(85, '洗濯物')).toMatchObject({ reading: 'せんたくもの', dictId: '1391020' })
    expect(word(85, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
    expect(word(85, 'つけ')).toMatchObject({ dictId: '1495770', sense: 2 })
  })
  it('day 86: 天皇誕生日 on 二月二十三日, a holiday; デパート and 映画館 open; rain from the evening; pins', () => {
    const { headline, text } = item(86).src
    expect(headline).toContain('天皇誕生日')
    expect(text).toContain('きょう二月二十三日は、天皇誕生日で、国民の祝日です')
    expect(text).toContain('市役所の窓口も閉まっています')
    expect(text).toContain('駅前のデパートや映画館は、いつもどおり営業しています')
    expect(text).toContain('夕方から雨になって、夜は強く降る所もある見込み')
    expect(word(86, '二十三日')).toMatchObject({ reading: 'にじゅうさんにち', dictId: '2738200', sense: 0 })
    expect(word(86, '誕生日')).toMatchObject({ reading: 'たんじょうび', dictId: '1419110' })
    expect(word(86, '映画館')).toMatchObject({ reading: 'えいがかん', dictId: '1173750' })
    expect(word(86, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 87: graduation season early to mid-March; the 駅前の花屋 busy with bouquet orders, order early; hearsay そう', () => {
    const { headline, text } = item(87).src
    expect(headline).toContain('卒業式シーズン')
    expect(text).toContain('三月の初めから半ばにかけて、卒業式があります')
    expect(text).toContain('駅前の花屋では、卒業する人に贈る花束の注文が増えていて')
    expect(text).toContain('早めに注文してください')
    expect(word(87, '花束')).toMatchObject({ reading: 'はなたば' })
    expect(word(87, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 88: the spring traffic-safety week 三月一日 – 七日 from next Monday, for April\'s new pupils; pins', () => {
    const { headline, text } = item(88).src
    expect(headline).toContain('交通安全')
    expect(text).toContain('来週の月曜日、三月一日から七日まで、春の交通安全週間')
    expect(text).toContain('四月から小学校に入る子どもたち')
    expect(text).toContain('横断歩道の前では、スピードを落としてください')
    expect(word(88, '一日')).toMatchObject({ reading: 'ついたち', dictId: '2225040' })
    expect(word(88, '七日')).toMatchObject({ reading: 'なのか', dictId: '1579630', sense: 0 })
    expect(word(88, '交通安全')).toMatchObject({ reading: 'こうつうあんぜん', dictId: '1272290' })
    expect(word(88, '横断歩道')).toMatchObject({ reading: 'おうだんほどう', dictId: '1180910' })
  })
  it('day 89: a university\'s graduation yesterday (約千二百人), はかま姿, photos at the gate; pins', () => {
    const { headline, text } = item(89).src
    expect(headline).toContain('はかま姿')
    expect(text).toContain('きのう、市内の大学で卒業式があり、約千二百人の学生が卒業しました')
    expect(text).toContain('はかま姿で式に出ました')
    expect(text).toContain('四月から、社会人として頑張ります')
    expect(word(89, '四年間')).toMatchObject({ reading: 'よねんかん', gloss: 'four years' })
    expect(word(89, '女子学生')).toMatchObject({ reading: 'じょしがくせい', dictId: '1761910' })
    expect(word(89, '社会人')).toMatchObject({ reading: 'しゃかいじん', dictId: '1322770' })
    expect(word(89, '姿')).toMatchObject({ dictId: '1307710', sense: 4 })
    expect(word(89, '出')).toMatchObject({ dictId: '1338240', sense: 6 })
  })
  it('day 90: 春の嵐 from dawn, some trains delayed, weakening by midday and sunny in the afternoon; pins', () => {
    const { headline, text } = item(90).src
    expect(headline).toBe('春の嵐、朝の電車に遅れ')
    expect(text).toContain('明け方から強い風と雨になりました')
    expect(text).toContain('一部の電車が遅れて')
    expect(text).toContain('雨と風は昼ごろまでに弱まって、午後は晴れる見込み')
    expect(text).not.toContain('中央公園')
    expect(word(90, '午前中')).toMatchObject({ reading: 'ごぜんちゅう', dictId: '1269070' })
    expect(word(90, '気をつけ')?.dictId).toBe('1591990')
    expect(word(90, '見込み')).toMatchObject({ dictId: '1604480', sense: 1 })
  })
  it('day 91: moving season March–April, book early (end of March hard), 粗大ごみ by application; pins', () => {
    const { headline, text } = item(91).src
    expect(headline).toBe('引っ越しシーズン、始まる')
    expect(text).toContain('三月と四月は、一年で引っ越しが一番多い時期')
    expect(text).toContain('三月の終わりの週末は、特に予約が取りにくい')
    expect(text).toContain('粗大ごみとして市に申し込んでから出してください')
    expect(word(91, '粗大ごみ')).toMatchObject({ reading: 'そだいごみ', dictId: '1397030' })
    expect(word(91, 'かかっ')).toMatchObject({ dictId: '1207590', sense: 12 })
    expect(word(91, '取り')).toMatchObject({ dictId: '1326980', sense: 9 })
    expect(word(91, '出し')).toMatchObject({ dictId: '1338180', sense: 1 })
  })
})
