// The week 20 news items (content/news/day134.yaml … day140.yaml) and day files, compiled with the real dictionary.
// Local news (the unnamed 市) except day 135 (the southern tea regions) and day 138 (national): bicycle accidents
// up in April (helmets), the first 新茶 picking (in the 市's shops from the end of April), the spring 交通安全運動
// (from Wed 14 Apr until next Friday; bicycles on the left, pedestrians first), 新緑 on the hills (a walking event
// this Sunday), the Golden Week booking peak (昭和の日 29 Apr, 1–5 May; 1–3 May almost full at popular times), the
// 中央公園 flea market Sat 17 – Sun 18 Apr (120 stalls, sunny), and a fine Sunday for 衣替え.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [134, 135, 136, 137, 138, 139, 140]
const DATES: Record<number, [string, string, string]> = {
  134: ['2027-04-12', '月曜日', '百三十四日目'],
  135: ['2027-04-13', '火曜日', '百三十五日目'],
  136: ['2027-04-14', '水曜日', '百三十六日目'],
  137: ['2027-04-15', '木曜日', '百三十七日目'],
  138: ['2027-04-16', '金曜日', '百三十八日目'],
  139: ['2027-04-17', '土曜日', '百三十九日目'],
  140: ['2027-04-18', '日曜日', '百四十日目'],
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

describe.skipIf(!hasData)('week 20 news', () => {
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
  it('story ruling 1 and the plan: the GW dates, the sunny Saturday, the flea market, the road-safety rules', () => {
    expect(item(138).src.text).toContain('四月二十九日の昭和の日と、五月一日から五日までの五連休があります')
    expect(item(138).src.text).toContain('五月一日から三日までは、人気の時間帯の列車がほぼ満席になっています')
    expect(item(139).src.text).toContain('きょうとあすの二日間、中央公園でフリーマーケットが開かれます')
    expect(item(139).src.text).toContain('百二十のお店が並びます')
    expect(item(139).src.text).toContain('きょうは朝からよく晴れて')
    expect(item(136).src.text).toContain('自転車は車道の左側を走るのが基本で、歩道を走れる所でも、歩く人が優先です')
  })
  it('day 134: more bicycle accidents in April (二割 more than March); helmets; pins', () => {
    const { headline, text } = item(134).src
    expect(headline).toBe('新生活の春、自転車の事故に注意')
    expect(text).toContain('三月より二割ほど多かったそうです')
    expect(text).toContain('ヘルメットをかぶるようにしましょう')
    expect(word(134, '二割')).toMatchObject({ reading: 'にわり', dictId: '1461460' })
    expect(word(134, '起き')).toMatchObject({ dictId: '1223640', sense: 2 })
    expect(word(134, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
    expect(word(134, 'よう')?.gloss).toContain('so that')
    expect(word(134, '持っ')).toMatchObject({ dictId: '1315720', sense: 1 })
  })
  it('day 135: the first 新茶 picking has begun in the south, a little early; in the 市\'s shops from the end of the month; pins', () => {
    const { headline, text } = item(135).src
    expect(headline).toBe('南の産地で、新茶の摘み取りが始まる')
    expect(text).toContain('今年最初の新茶の摘み取りが始まりました')
    expect(text).toContain('予想より少し早い始まりになりました')
    expect(text).toContain('今月の終わりごろから新茶が並ぶ予定です')
    expect(all(135, '摘み取り')).toHaveLength(2)
    expect(all(135, '摘み取り').every((t) => t.reading === 'つみとり' && t.dictId === '2852060')).toBe(true)
    expect(word(135, '早い')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(word(135, '早く')).toMatchObject({ dictId: '1404975', sense: 1 })
    expect(word(135, '終わり')?.dictId).toBe('1589590')
  })
  it('day 136: the spring 交通安全運動 from today until next Friday; police at the station-front crossing; pins', () => {
    const { headline, text } = item(136).src
    expect(headline).toBe('春の交通安全運動、交差点に警察官')
    expect(text).toContain('きょうから来週の金曜日まで、春の交通安全運動が行われます')
    expect(text).toContain('スマートフォンを見ながら走らないことや、夜はライトをつけること')
    expect(all(136, '運動').every((t) => t.dictId === '1172910' && t.sense === 1)).toBe(true)
    expect(word(136, 'スマートフォン')).toMatchObject({ reading: 'すまーとふぉん', dictId: '2304550' })
    expect(word(136, '一人一人')).toMatchObject({ reading: 'ひとりひとり', dictId: '1612530' })
    expect(word(136, '走れる')).toMatchObject({ reading: 'はしれる', base: '走る', dictId: '1402540' })
    expect(word(136, 'つける')?.dictId).toBe('1610400')
    expect(word(136, '守っ')).toMatchObject({ dictId: '1327120', sense: 1 })
  })
  it('day 137: 新緑 on the hills north of the 市; a 五キロ walking event this Sunday; pins', () => {
    const { headline, text } = item(137).src
    expect(headline).toBe('山が新緑に、日曜日は歩くイベントも')
    expect(text).toContain('山全体が明るい緑色になってきました')
    expect(text).toContain('今度の日曜日には、山のふもとの公園から、新緑の中を歩くイベントが開かれます')
    expect(word(137, '緑色')).toMatchObject({ reading: 'みどりいろ', dictId: '1555320' })
    expect(word(137, '後')).toMatchObject({ reading: 'あと', dictId: '1269320', sense: 1 })
    expect(word(137, 'お年寄り')).toMatchObject({ reading: 'おとしより', dictId: '2859199' })
    expect(word(137, '主催者')).toMatchObject({ reading: 'しゅさいしゃ', dictId: '1325470' })
    expect(word(137, 'だれ')?.dictId).toBe('1416830')
    expect(word(137, '約')?.dictId).toBe('1538100')
    expect(word(137, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
    expect(word(137, '出')).toMatchObject({ dictId: '1338240', sense: 4 })
  })
  it('day 138: the GW booking peak (national); dates read correctly; pins', () => {
    const { headline } = item(138).src
    expect(headline).toBe('ゴールデンウィークの予約、ピークに')
    expect(word(138, '二週間')).toMatchObject({ reading: 'にしゅうかん', dictId: '1461990' })
    expect(word(138, '二十九日')).toMatchObject({ reading: 'にじゅうくにち', dictId: '2738470', sense: 0 })
    expect(all(138, '一日')).toHaveLength(2)
    expect(all(138, '一日').every((t) => t.reading === 'ついたち' && t.dictId === '2225040')).toBe(true)
    expect(word(138, '五日')).toMatchObject({ reading: 'いつか', dictId: '1268570', sense: 0 })
    expect(word(138, '三日')).toMatchObject({ reading: 'みっか', dictId: '1301330', sense: 0 })
    expect(word(138, '観光地')).toMatchObject({ reading: 'かんこうち', dictId: '1214890' })
    expect(word(138, 'あと')).toMatchObject({ dictId: '1269320', sense: 3 })
    expect(word(138, '迎え')).toMatchObject({ dictId: '1253190', sense: 3 })
    expect(words(138).some((t) => t.surface === '日' && t.reading === 'にち')).toBe(false)
    expect(all(138, '時間帯')).toHaveLength(2)
    expect(all(138, '時間帯').every((t) => t.reading === 'じかんたい' && t.dictId === '1316010' && t.sense === 0)).toBe(true)
  })
  it('day 139: the 中央公園 flea market, 十時–午後三時, free entry; pins', () => {
    const { headline, text } = item(139).src
    expect(headline).toBe('中央公園でフリーマーケット、百二十のお店')
    expect(text).toContain('時間は朝十時から午後三時までで、入場は無料です')
    expect(all(139, 'フリーマーケット')).toHaveLength(2)
    expect(all(139, 'フリーマーケット').every((t) => t.dictId === '1111900')).toBe(true)
    expect(word(139, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(139, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260' })
    expect(word(139, '開か')).toMatchObject({ dictId: '1202440', sense: 4 })
  })
  it('day 140: a fine Sunday for 衣替え: wash or send to the cleaners, dry, 防虫剤; a light jacket within reach; pins', () => {
    const { headline, text } = item(140).src
    expect(headline).toBe('新緑の週末、衣替えにちょうどいい晴れ')
    expect(text).toContain('よく乾かしてから、防虫剤といっしょにしまいましょう')
    expect(text).toContain('薄い上着を一枚、すぐ出せる所に残しておくと便利です')
    expect(word(140, '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260' })
    expect(word(140, '防虫剤')).toMatchObject({ reading: 'ぼうちゅうざい', dictId: '1520520' })
    expect(word(140, '一枚')).toMatchObject({ reading: 'いちまい', dictId: '1166710' })
    expect(word(140, '出せる')).toMatchObject({ reading: 'だせる', base: '出す', dictId: '1338180' })
    expect(word(140, 'しまう')).toMatchObject({ dictId: '1305380', sense: 2 })
    expect(word(140, '出し')).toMatchObject({ dictId: '1338180', sense: 4 })
    expect(word(140, 'おく')).toMatchObject({ dictId: '1421850', sense: 9 })
  })
})
