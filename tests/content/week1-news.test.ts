// The week 1 news items (content/news/day4.yaml … day7.yaml), compiled with the real dictionary.
// Day 5's break-in feeds day5-sato-burglary, so it must mention 鍵.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import type { ContentBuild } from '../../scripts/lib/pipeline'
import { fullBuild } from '../helpers/build'

const hasData = existsSync('data/raw/jmdict-eng.json') && existsSync('data/raw/jpn_sentences.tsv')
const DAYS = [4, 5, 6, 7]
let build: ContentBuild

beforeAll(async () => {
  if (hasData) build = await fullBuild()
}, 120000)

const item = (day: number) => {
  const n = build.news.find((x) => x.src.day === day)
  if (!n) throw new Error(`no news for day ${day}`)
  return n
}

describe.skipIf(!hasData)('week 1 news', () => {
  it.each(DAYS)('day %i compiles with no errors', (day) => {
    item(day)
    expect(build.issues.filter((i) => i.level === 'error' && i.questId === `news-day${day}`)).toEqual([])
  })
  it.each(DAYS)('day %i has 3 to 5 sentences', (day) => {
    const count = item(day).result.news.sentences.length
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(5)
  })
  it.each(DAYS)('day %i has no {player}', (day) => {
    const { src } = item(day)
    expect(src.headline + src.text).not.toContain('{player}')
  })
  it('day 5 mentions 鍵 (feeds day5-sato-burglary)', () => {
    expect(item(5).src.text).toContain('鍵')
  })
  it('each day has a day file', () => {
    for (const day of DAYS) expect(build.days.some((d) => d.day === day)).toBe(true)
  })
})
