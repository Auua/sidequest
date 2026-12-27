// The week 6 news items (content/news/day36.yaml … day42.yaml) and day files, compiled with the real dictionary.
// She is back in town, so the news is local again (the unnamed 市): 仕事始め, 寒の入り, the 出初式 in 中央公園 (good news),
// 七草がゆ, the snow that delays trains on the morning of day 40 (day40-delay), the 成人式 on Mon 11 Jan, and 鏡開き on Sun 10 Jan.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [36, 37, 38, 39, 40, 41, 42]
const DATES: Record<number, [string, string, string]> = {
  36: ['2027-01-04', '月曜日', '三十六日目'],
  37: ['2027-01-05', '火曜日', '三十七日目'],
  38: ['2027-01-06', '水曜日', '三十八日目'],
  39: ['2027-01-07', '木曜日', '三十九日目'],
  40: ['2027-01-08', '金曜日', '四十日目'],
  41: ['2027-01-09', '土曜日', '四十一日目'],
  42: ['2027-01-10', '日曜日', '四十二日目'],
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

describe.skipIf(!hasData)('week 6 news', () => {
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
  it('day 36: 仕事始め and 会社員 are one word each; 市役所 opens again (closed 29 Dec – 3 Jan, day 29); ために is "sake"', () => {
    expect(item(36).src.text).toContain('市役所も、けさ八時半に窓口を開けました')
    expect(word(36, '仕事始め')).toMatchObject({ reading: 'しごとはじめ', dictId: '2133380' })
    expect(word(36, '会社員')?.dictId).toBe('1198560')
    expect(word(36, '開け')).toMatchObject({ dictId: '1202450', sense: 1 })
    expect(word(36, 'ため')).toMatchObject({ dictId: '1157080', sense: 1 })
  })
  it('day 37: 寒の入り one word, 寒の内 glossed, 四日 よっか, うがい gargling; the coldest morning of the winter', () => {
    expect(item(37).src.text).toContain('マイナス四度で、この冬いちばんの寒さ')
    expect(word(37, '寒の入り')).toMatchObject({ reading: 'かんのいり', dictId: '1867840' })
    expect(word(37, '寒の内')?.gloss).toContain('coldest season')
    expect(word(37, '四日')).toMatchObject({ reading: 'よっか', dictId: '1307320', sense: 0 })
    expect(word(37, 'うがい')?.dictId).toBe('1577660')
  })
  it('day 38: the 出初式 in 中央公園 (good news): 出初式, 消防士, はしご乗り, 大喜び merged; 一人 ひとり', () => {
    expect(item(38).src.text).toContain('中央公園で、市の消防の出初式')
    expect(word(38, '出初式')).toMatchObject({ reading: 'でぞめしき', dictId: '1339190' })
    expect(word(38, '消防士')?.dictId).toBe('1350350')
    expect(word(38, 'はしご乗り')).toMatchObject({ reading: 'はしごのり', dictId: '1759130' })
    expect(word(38, '大喜び')).toMatchObject({ reading: 'おおよろこび', dictId: '1413310' })
    expect(word(38, '一人')?.reading).toBe('ひとり')
    expect(word(38, '消防')).toMatchObject({ dictId: '1350340', sense: 1 })
  })
  it('day 39: 七草がゆ on 七日 なのか; the 七草 sets selling since yesterday (day38-nanakusa); おかゆ is お粥; hearsay そう', () => {
    expect(item(39).src.text).toContain('きのうから七草のセットがよく売れています')
    expect(word(39, '七日')).toMatchObject({ reading: 'なのか', dictId: '1579630', sense: 0 })
    expect(word(39, '七草がゆ')?.dictId).toBe('1721420')
    expect(word(39, 'おかゆ')?.dictId).toBe('2122810')
    expect(word(39, 'そう')).toMatchObject({ dictId: '1006650', sense: 1 })
  })
  it('day 40: the overnight snow delays trains this morning (day40-delay); 出る "appear", うち "during", いる 居る', () => {
    const { headline, text } = item(40).src
    expect(headline).toContain('電車に遅れが出ています')
    expect(text).toContain('朝から多くの電車が遅れていて')
    expect(word(40, '出')).toMatchObject({ base: '出る', dictId: '1338240', sense: 4 })
    expect(word(40, 'うち')).toMatchObject({ dictId: '1457730', sense: 1 })
    expect(words(40).filter((t) => t.base === 'いる').every((t) => t.dictId === '1577980')).toBe(true)
  })
  it('day 41: the 成人式 on Monday the 11th (成人の日) at the 市民会館; 十一日, 美容院 merged; 会え is 会う', () => {
    expect(item(41).src.text).toContain('十一日の月曜日は成人の日')
    expect(word(41, '十一日')).toMatchObject({ reading: 'じゅういちにち', dictId: '2723090', sense: 0 })
    expect(word(41, '成人の日')?.dictId).toBe('1375750')
    expect(word(41, '成人式')?.dictId).toBe('1764080')
    expect(word(41, '市民会館')?.dictId).toBe('1308710')
    expect(word(41, '美容院')?.dictId).toBe('1486680')
    expect(word(41, '会え')).toMatchObject({ base: '会う', reading: 'あえ' })
    expect(word(41, '出')).toMatchObject({ dictId: '1338240', sense: 6 })
  })
  it('day 42: 鏡開き on 十一日 in many regions, some families today (Sun 10 Jan); 木槌, お餅, お汁粉; 割る "break"', () => {
    const { text } = item(42).src
    expect(text).toContain('多くの地域で一月十一日')
    expect(text).toContain('日曜日のきょう、鏡開きをする家もあります')
    expect(word(42, '鏡開き')?.dictId).toBe('1799510')
    expect(word(42, '木槌')).toMatchObject({ reading: 'きづち', dictId: '1807530' })
    expect(word(42, 'お餅')?.dictId).toBe('1002700')
    expect(word(42, 'お汁粉')).toMatchObject({ reading: 'おしるこ', dictId: '2588000' })
    expect(word(42, '割り')).toMatchObject({ dictId: '1208000', sense: 2 })
    expect(word(42, '下げ')).toMatchObject({ dictId: '1184170', sense: 3 })
  })
})
