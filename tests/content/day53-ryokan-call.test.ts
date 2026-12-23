// Scripted playthrough of the real day53-ryokan-call quest (content/quests/day53/ryokan-call.yaml) with QuestRunner.
// Day 53 夜 at home (all profiles): booking 旅館「やまゆり」 by phone. 二十三日に、空いている部屋はありませんか (the target),
// the last free room, 送迎バスって、ありますか (って for all profiles, ruling 6), 雪で電車が止まった場合は… (場合は review);
// f-m books for two, the other profiles for one; a casual 二十三日、空いてる？ is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day53/ryokan-call.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (): StoryState => ({
  day: 53,
  completedToday: ['day53-sato-slip'],
  taughtToday: [],
  flags: { sato_helped: true },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const lineText = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  if (n.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const choiceTexts = (q: CompiledQuest, id: string): string[] => {
  const n = node(q, id)
  if (n.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n.options.map((o) => o.text.raw)
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const playMain = (q: CompiledQuest) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'staff_hello'])
  r.choose(0)
  walk(r, ['staff_date'])
  expect(r.submit('空いている部屋はありませんか')).toEqual({ correct: false })
  expect(r.submit('二十三日に、空いている部屋はありませんか')).toEqual({ correct: true })
  walk(r, ['staff_guests'])
  r.choose(1)
  walk(r, ['staff_last', 'staff_plan'])
  r.choose(0)
  walk(r, ['staff_name', 'staff_times'])
  expect(r.submit('送迎バス')).toEqual({ correct: false })
  expect(r.submit('駅からの送迎バスって、ありますか')).toEqual({ correct: true })
  walk(r, ['staff_bus'])
  r.choose(0)
  walk(r, ['staff_bus_ok'])
  expect(r.submit('雪')).toEqual({ correct: false })
  expect(r.submit('雪で電車が止まった場合は、どうなりますか')).toEqual({ correct: true })
  walk(r, ['staff_cancel', 'staff_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day53-ryokan-call playthrough', () => {
  it('main path (f-m): ありませんか, って, 場合は; no flags', () => {
    const r = playMain(fm)
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(
      expect.arrayContaining(['grammar:g-wa-arimasen-ka', 'grammar:g-tte', 'grammar:g-o-suru', 'grammar:g-baai-wa']),
    )
    expect(r.state.flags).toEqual({ sato_helped: true })
  })

  it('main path (f-f, alone): the same flow; って (ruling 6) and the solo 場合は price', () => {
    const r = playMain(ff)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-tte', 'grammar:g-koto-ni-suru', 'grammar:g-baai-wa']))
  })

  it('ruling 2: f-m books for two with ハルト, other profiles for one', () => {
    expect(lineText(fm, 'open')).toContain('ハルト')
    expect(lineText(ff, 'open')).toContain('一人で')
    expect(lineText(ff, 'open')).not.toContain('ハルト')
    expect(choiceTexts(fm, 'guests').join()).toContain('二')
    expect(choiceTexts(ff, 'guests').join()).not.toContain('二')
    expect(lineText(fm, 'staff_plan')).toContain('三万三千円')
    expect(lineText(ff, 'staff_plan')).toContain('お一人でご利用の場合は')
    expect(lineText(fm, 'close')).toContain('ハルト')
    expect(lineText(ff, 'close')).not.toContain('ハルト')
  })

  it('carries the booking details day54-packing repeats', () => {
    expect(lineText(fm, 'staff_last')).toContain('一部屋だけ')
    expect(lineText(fm, 'staff_times')).toContain('チェックインは午後三時から')
    expect(lineText(fm, 'staff_times')).toContain('チェックアウトは午前十時')
    expect(lineText(fm, 'staff_times')).toContain('六時半ごろ')
    expect(lineText(fm, 'staff_bus')).toContain('無料の送迎バス')
    expect(lineText(fm, 'staff_bus_ok')).toContain('二時半')
    expect(lineText(fm, 'staff_cancel')).toContain('前日は半額、当日は全額')
    expect(lineText(fm, 'staff_end')).toContain('メールでお送りいたします')
  })

  it('slip: 二十三日、空いてる？ gets a note, then only the two polite openings', () => {
    const r = start(fm, 'intro')
    const n = node(fm, 'intro')
    if (n.type !== 'choice') throw new Error('intro')
    expect(n.options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('intro_again')
    const again = choiceTexts(fm, 'intro_again')
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('空いてる'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('staff_date')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['arimasen_q', 'staff_guests'],
      ['bus_q', 'staff_bus'],
      ['snow_q', 'staff_cancel'],
    ] as const) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(fm, id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['arimasen_q', '23日に空いている部屋はありませんか', 'staff_guests'],
    ['arimasen_q', '二十三日に、空いている部屋はありますか', 'staff_guests'],
    ['bus_q', '送迎バスはありますか', 'staff_bus'],
    ['snow_q', '雪で電車が止まったら、どうなりますか', 'staff_cancel'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(fm, id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['arimasen_q', '二十四日に空いている部屋はありませんか'],
    ['arimasen_q', '二十三日'],
    ['bus_q', 'タクシーってありますか'],
    ['snow_q', '雨で電車が止まった場合は、どうなりますか'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(fm, id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, home 夜 slot after the slip', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day53-ryokan-call')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day53.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day53-sato-slip', location: 'home', time: '朝' },
      { quest: 'day53-ryokan-call', location: 'home', time: '夜' },
      { review: true, location: 'home', time: '夜' },
    ])
  }, 120000)
})
