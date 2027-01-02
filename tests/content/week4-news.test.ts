// The week 4 news items (content/news/day22.yaml … day29.yaml) and day files, compiled with the real dictionary.
// Day 23's ゆず湯 at the town's 銭湯 feeds day23-yuzu and day23-sento; day 27's snow in the north feeds day28-packing.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [22, 23, 24, 25, 26, 27, 28, 29]
const DATES: Record<number, [string, string, string]> = {
  22: ['2026-12-21', '月曜日', '二十二日目'],
  23: ['2026-12-22', '火曜日', '二十三日目'],
  24: ['2026-12-23', '水曜日', '二十四日目'],
  25: ['2026-12-24', '木曜日', '二十五日目'],
  26: ['2026-12-25', '金曜日', '二十六日目'],
  27: ['2026-12-26', '土曜日', '二十七日目'],
  28: ['2026-12-27', '日曜日', '二十八日目'],
  29: ['2026-12-28', '月曜日', '二十九日目'],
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

describe.skipIf(!hasData)('week 4 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 6 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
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
  it('day 23 offers ゆず湯 at the town 銭湯 tonight, with no price (feeds day23-yuzu, day23-sento)', () => {
    const { text } = item(23).src
    expect(text).toContain('町の銭湯でも、今夜はゆず湯')
    expect(text).toContain('ゆずとかぼちゃ')
    expect(text).not.toContain('円')
    expect(words(23).find((t) => t.surface === 'ゆず湯')).toMatchObject({ reading: 'ゆずゆ', dictId: '2775800' })
  })
  it('day 27 warns of heavy snow in 北日本 until about the 29th (feeds day28-packing)', () => {
    const { text } = item(27).src
    expect(text).toContain('29日ごろにかけて、北日本では大雪')
    expect(words(27).find((t) => t.surface === '一日')).toMatchObject({ reading: 'いちにち', dictId: '1576260', sense: 0 })
    expect(words(27).find((t) => t.surface === '降り')).toMatchObject({ reading: 'ふり', base: '降る', dictId: '1282790' })
  })
  it('day 29 dates and words: 1月 いちがつ, 3日 みっか, 仕事納め one word', () => {
    expect(words(29).find((t) => t.surface === '1月')).toMatchObject({ reading: 'いちがつ', dictId: '1162120' })
    expect(words(29).find((t) => t.surface === '3日')).toMatchObject({ reading: 'みっか', dictId: '1301330', sense: 0 })
    expect(words(29).find((t) => t.surface === '仕事納め')?.dictId).toBe('2829599')
  })
  it('merged words: 指定席, 自由席, 高速道路, 午前中, 今まで, 会社員', () => {
    for (const [day, surface] of [[22, '指定席'], [22, '自由席'], [22, '高速道路'], [28, '午前中'], [24, '今まで'], [29, '会社員']] as const) {
      expect(words(day).find((t) => t.surface === surface)?.dictId, `${surface} (day ${day})`).toBeDefined()
    }
  })
  it('hearsay そう is pinned to "I hear that" on days 23 and 24', () => {
    for (const day of [23, 24]) {
      const t = words(day).find((x) => x.surface === 'そう')
      expect(t?.dictId).toBe('1006650')
      expect(t?.sense).toBe(1)
    }
  })
  it('senses: 風邪をひく catch, 夜遅く late, 会えて is 会う', () => {
    expect(words(23).find((t) => t.surface === 'ひか')).toMatchObject({ dictId: '1169250', sense: 5 })
    expect(words(25).find((t) => t.surface === '遅く')).toMatchObject({ dictId: '1421970', sense: 1 })
    expect(words(26).find((t) => t.surface === '会え')).toMatchObject({ base: '会う', reading: 'あえ' })
  })
})
