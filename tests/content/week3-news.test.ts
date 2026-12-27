// The week 3 news items (content/news/day15.yaml … day21.yaml) and day files, compiled with the real dictionary.
// Day 17's prize bread feeds day17-bakery; day 20's market feeds day20-market.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [15, 16, 17, 18, 19, 20, 21]
const DATES: Record<number, [string, string, string]> = {
  15: ['2026-12-14', '月曜日', '十五日目'],
  16: ['2026-12-15', '火曜日', '十六日目'],
  17: ['2026-12-16', '水曜日', '十七日目'],
  18: ['2026-12-17', '木曜日', '十八日目'],
  19: ['2026-12-18', '金曜日', '十九日目'],
  20: ['2026-12-19', '土曜日', '二十日目'],
  21: ['2026-12-20', '日曜日', '二十一日目'],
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

describe.skipIf(!hasData)('week 3 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 5 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(5)
  })
  it.each(DAYS)('day %i has no {player} and is authored', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
    expect(src.source).toBe('authored')
  })
  it.each(DAYS)('day %i has a day file with its date, weekday and title', (day) => {
    const d = build.days.find((x) => x.day === day)
    expect(d).toBeDefined()
    const [date, weekday, title] = DATES[day]!
    expect(d).toMatchObject({ date, weekday, title })
  })
  it('day 17 names the bakery and its prize bread (feeds day17-bakery)', () => {
    const { text } = item(17).src
    expect(text).toContain('駅前のパン屋')
    expect(text).toContain('りんごパン')
    expect(words(17).find((t) => t.surface === 'りんごパン')?.gloss).toBe('apple bread')
  })
  it('day 20 puts the Christmas market in 中央公園 (feeds day20-market)', () => {
    expect(item(20).src.text).toContain('中央公園でクリスマスマーケット')
  })
  it('readings: 12月 がつ, ホームの端 はし, 開いています あいて', () => {
    expect(words(16).find((t) => t.surface === '月')?.reading).toBe('がつ')
    expect(words(16).find((t) => t.surface === '端')?.reading).toBe('はし')
    expect(words(20).find((t) => t.surface === '開い')?.reading).toBe('あい')
  })
  it('hearsay そう is pinned to "I hear that" on days 15, 16 and 18', () => {
    for (const day of [15, 16, 18]) {
      const t = words(day).find((x) => x.surface === 'そう')
      expect(t?.dictId).toBe('1006650')
      expect(t?.sense).toBe(1)
    }
  })
})
