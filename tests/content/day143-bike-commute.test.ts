// Scripted playthrough of the real day143-bike-commute quest (content/quests/day143/bike-commute.yaml).
// Day 143, 朝 at the station (Wed 21 Apr; all profiles): the first bicycle commute in the rain. Ride in a raincoat or
// walk (sets commute_rain); holding an umbrella while riding is the slip. The 駐輪場's sign (一日 ¥150 / 一か月 ¥1,800),
// how often she will ride, and (riding) which ticket. Targets g-te-naide, g-kikan-ni-kaisuu and g-ba on every path.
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
  day: 143,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const TARGETS = ['g-te-naide', 'g-kikan-ni-kaisuu', 'g-ba']

const SRC = readFileSync('content/quests/day143/bike-commute.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day143-bike-commute playthrough', () => {
  it.each([
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ] as const)('ride, often %i, pay %i → train; commute_rain = ride; targets taught', (often, pay) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['morning', 'news'])
    r.choose(0)
    walk(r, ['ride_go', 'ride_road', 'lot', 'sign', 'ba_ride'])
    r.choose(often)
    walk(r, [often === 0 ? 'calc_three' : 'calc_every'])
    expect(nodeOf(r)).toBe('pay')
    r.choose(pay)
    walk(r, [pay === 0 ? 'pay_day' : 'pay_month', 'train'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ commute_rain: 'ride' })
    for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it.each([0, 1])('walk, often %i → no ticket, train; commute_rain = walk; targets taught', (often) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['morning', 'news'])
    r.choose(1)
    walk(r, ['walk_go', 'lot', 'sign', 'ba_walk'])
    r.choose(often)
    walk(r, [often === 0 ? 'calc_three' : 'calc_every', 'walk_later', 'train'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ commute_rain: 'walk' })
    for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: riding with an umbrella gets a note, then only ride or walk', () => {
    const opts = choiceOf(quest, 'decide').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('傘を差して')
    const r = new QuestRunner(quest, fresh())
    walk(r, ['morning', 'news'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['umbrella_slip'])
    expect(nodeOf(r)).toBe('decide_again')
    expect(choiceOf(quest, 'decide_again').options).toHaveLength(2)
    expect(r.state.flags).toEqual({})
    for (const [i, first, flag] of [
      [0, 'ride_go', 'ride'],
      [1, 'walk_go', 'walk'],
    ] as const) {
      const s = new QuestRunner({ ...quest, start: 'decide_again' }, fresh())
      s.choose(i)
      expect(nodeOf(s)).toBe(first)
      expect(s.state.flags).toEqual({ commute_rain: flag })
    }
  })

  it('targets and canon in the text', () => {
    expect(lineOf(quest, 'news').text.raw).toContain('傘を差さないで、レインコートを着て')
    expect(lineOf(quest, 'train').text.raw).toContain('走らないで間に合った')
    expect(lineOf(quest, 'ba_ride').text.raw).toContain('雨が止めば')
    expect(lineOf(quest, 'ba_walk').text.raw).toContain('雨が止めば')
    expect(choiceOf(quest, 'often').text?.raw).toContain('週に何回')
    const sign = lineOf(quest, 'sign').text.raw
    for (const s of ['百五十円', '千八百円', '午前五時', '午前一時']) expect(sign).toContain(s)
    expect(lineOf(quest, 'train').text.raw).toContain('八時十分')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day143.yaml: station 朝 first, review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day143.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day143-bike-commute', location: 'station', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
