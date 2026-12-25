// Scripted playthrough of the real day148-pharmacy quest (content/quests/day148/pharmacy.yaml).
// Day 148, 夕方 at the 薬局 (Mon 26 Apr; station away slot, all profiles): after the study group she buys tablets and
// drops for the Golden Week trip; typed: the same medicine, 四日分 left, a three-day trip; the 薬剤師: 田舎のほうが花粉が
// 少ないとは限りません (target g-to-wa-kagiranai on every path); cutting the explanation short is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 148,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day148/pharmacy.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const toCountry = (r: QuestRunner, hi = '前と同じ薬をください', left = '四日分です', trip = '三日間です') => {
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('pharm_hi')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('風邪薬をください')).toEqual({ correct: false })
  expect(r.submit(hi)).toEqual({ correct: true })
  walk(r, ['techou'])
  expect(nodeOf(r)).toBe('left_q')
  expect(r.submit('もうありません')).toEqual({ correct: false })
  expect(r.submit(left)).toEqual({ correct: true })
  expect(nodeOf(r)).toBe('trip_q')
  expect(r.submit('一週間です')).toEqual({ correct: false })
  expect(r.submit(trip)).toEqual({ correct: true })
  walk(r, ['pharm_box'])
}
const finish = (r: QuestRunner) => {
  walk(r, ['pharm_train', 'pharm_techou', 'pay', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-to-wa-kagiranai')
}

describe('day148-pharmacy playthrough', () => {
  for (const country of [0, 1])
    for (const explain of [0, 1])
      it(`country ${country}, explain ${explain} → the end; target taught; no flags`, () => {
        const r = new QuestRunner(quest, fresh())
        toCountry(r, country ? '土曜日から実家に帰るので、前と同じ薬と目薬をください' : '前と同じ薬をください', country ? 'あと八錠です' : '四日分です', country ? '二泊三日です' : '土曜日から月曜日までです')
        r.choose(country)
        walk(r, [country ? 'c_yama' : 'c_inaka', 'pharm_kagiranai'])
        r.choose(explain)
        finish(r)
      })

  it('slip: cutting the explanation short gets a note, then only the two polite replies', () => {
    const opts = choiceOf(quest, 'explain').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('もう知っています')
    const r = new QuestRunner(quest, fresh())
    toCountry(r)
    r.choose(0)
    walk(r, ['c_inaka', 'pharm_kagiranai'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['explain_slip'])
    expect(nodeOf(r)).toBe('explain_again')
    expect(choiceOf(quest, 'explain_again').options).toHaveLength(2)
    r.choose(0)
    finish(r)
  })

  it('target and canon in the text', () => {
    expect(lineOf(quest, 'pharm_kagiranai').text.raw).toContain('花粉が少ないとは限りません')
    expect(lineOf(quest, 'open').text.raw).toContain('あと四日分しかない')
    expect(lineOf(quest, 'pharm_box').text.raw).toContain('七日分を一箱')
    expect(lineOf(quest, 'pay').text.raw).toContain('二千三百六十円')
  })

  it('compiles for every profile, no variants, no partner, meets the authoring minimums', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day148.yaml: the pharmacy at the station 夕方, second; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day148.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day148-pharmacy', location: 'station', away: 'pharmacy', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
