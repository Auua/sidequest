// The week 5 news items (content/news/day30.yaml … day35.yaml) and day files, compiled with the real dictionary.
// She is at her 実家 (not in 北日本) all week, so the news is national: the homecoming peak on 29 Dec (day 22 forecast it),
// the snow up north easing (day 27 forecast it until about the 29th), the clear first sunrise on 元日, a neutral university 駅伝, the return rush.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [30, 31, 32, 33, 34, 35]
const DATES: Record<number, [string, string, string]> = {
  30: ['2026-12-29', '火曜日', '三十日目'],
  31: ['2026-12-30', '水曜日', '三十一日目'],
  32: ['2026-12-31', '木曜日', '三十二日目'],
  33: ['2027-01-01', '金曜日', '三十三日目'],
  34: ['2027-01-02', '土曜日', '三十四日目'],
  35: ['2027-01-03', '日曜日', '三十五日目'],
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

describe.skipIf(!hasData)('week 5 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
  })
  it.each(DAYS)('day %i has no {player}, is authored and names no real university', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.headline + src.text).not.toMatch(/箱根|[一-龯ァ-ヺ]大学/u)
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('day 30: the homecoming rush peaks today; the snow up north has eased (day 27 forecast it until about the 29th)', () => {
    const { headline, text } = item(30).src
    expect(headline).toContain('帰省ラッシュがきょうピーク')
    expect(text).toContain('北日本の雪は弱くなりました')
    expect(word(30, '下り')).toMatchObject({ dictId: '1184370', sense: 2 })
    expect(word(30, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 2 })
  })
  it('day 31: おせち料理 and 商店街 are one word each; きょうのうちに is "within"', () => {
    expect(word(31, 'おせち料理')).toMatchObject({ reading: 'おせちりょうり', dictId: '1270460' })
    expect(word(31, '商店街')?.dictId).toBe('1347190')
    expect(word(31, 'うち')).toMatchObject({ dictId: '1457730', sense: 1 })
  })
  it('day 32: 年越しそば, soba the noodle, the wish ように; clear skies forecast for 元日 (feeds day 33)', () => {
    expect(item(32).src.text).toContain('初日の出が見られそう')
    expect(word(32, '年越しそば')).toMatchObject({ reading: 'としこしそば', dictId: '2600890' })
    expect(word(32, 'そば')).toMatchObject({ dictId: '1238460', sense: 1 })
    expect(word(32, 'ように')).toMatchObject({ dictId: '1013110', sense: 3 })
    expect(word(32, '除夜の鐘')?.dictId).toBe('2123510')
  })
  it('day 33: a clear first sunrise in many places (good news); けさ, うち and すごく senses', () => {
    const { headline, text } = item(33).src
    expect(headline).toContain('初日の出')
    expect(text).toContain('多くの所で晴れて')
    expect(word(33, 'けさ')?.dictId).toBe('1579100')
    expect(word(33, 'うち')).toMatchObject({ dictId: '1457730', sense: 1 })
    expect(word(33, 'すごく')).toMatchObject({ dictId: '1374550', sense: 3 })
  })
  it('day 34: the relay over two days: 二日間 ふつかかん, 二日 two days, 一日目, 二日目 glossed, たすき the sash', () => {
    expect(word(34, '二日間')).toMatchObject({ reading: 'ふつかかん', dictId: '2012690' })
    expect(word(34, '二日')).toMatchObject({ reading: 'ふつか', dictId: '1462900', sense: 1 })
    expect(word(34, '一日目')).toMatchObject({ reading: 'いちにちめ', dictId: '2843430' })
    expect(word(34, '二日目')).toMatchObject({ reading: 'ふつかめ', gloss: 'second day; day two' })
    expect(word(34, 'たすき')).toMatchObject({ dictId: '2013620', sense: 1 })
    expect(word(34, '応援')).toMatchObject({ dictId: '1179840', sense: 1 })
  })
  it('day 35: Uターン is one word (returning home), 上り is upbound, 過ごせ is 過ごす', () => {
    expect(word(35, 'Uターン')).toMatchObject({ reading: 'ゆーたーん', dictId: '1136720', sense: 1 })
    expect(word(35, '上り')).toMatchObject({ dictId: '1352510', sense: 2 })
    expect(word(35, '過ごせ')).toMatchObject({ base: '過ごす', reading: 'すごせ' })
    expect(word(35, 'いっぱい')).toMatchObject({ dictId: '1165670', sense: 2 })
  })
})
