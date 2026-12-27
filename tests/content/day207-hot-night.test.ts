// Scripted playthrough of the real day207-hot-night quest (content/quests/day207/hot-night.yaml) with QuestRunner.
// Day 207, 夜 at home (Thu 24 June; all profiles): the first 熱帯夜; the エアコン on 除湿 with a timer | the fan and the
// 除湿機; a LINE from 藤井さん, who can't sleep either; going over tomorrow's steps now is the slip. Teaches g-toki
// (bring-back) and repeats g-you-ga-nai and g-temo-hajimaranai, on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day207/hot-night.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-toki': ['n_child', 'fujii_sendai', 'fujii_tomorrow', 'close'],
  'g-you-ga-nai': ['fujii_sendai'],
  'g-temo-hajimaranai': ['n_worry'],
}
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 207,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, cool: 0 | 1, reply: 0 | 1, advice: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_heat'])
  r.choose(cool)
  walk(r, [cool === 0 ? 'n_aircon' : 'n_fan', 'n_child', 'n_bed', 'n_worry', 'n_phone', 'line1'])
  r.choose(reply)
  walk(r, ['fujii_sendai', 'fujii_tomorrow'])
  expect(nodeOf(r)).toBe('c_advice')
  let pick: 0 | 1
  if (advice === 'slip0' || advice === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_advice'])
    expect(nodeOf(r)).toBe('c_advice_again')
    pick = advice === 'slip0' ? 0 : 1
  } else pick = advice
  r.choose(pick)
  walk(r, [pick === 0 ? 'fujii_cool' : 'fujii_sleep', 'fujii_night', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day207-hot-night playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 1, 'slip0'],
    [1, 0, 'slip1'],
  ] as const)('cool %s, reply %s, advice %s: targets taught, no flags', (cool, reply, advice) => {
    for (const q of quests) {
      const r = play(q, cool, reply, advice)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('each target sits on its all-profile nodes, and the quest has no variants', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${g} on ${id}`).toContain(`grammar:${g}`)
    expect(SRC.split('\n').some((l) => l.includes('variants:'))).toBe(false)
  })

  it('the slip gets a note, then only the two good options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_advice').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const rest = choiceOf(q, 'c_advice_again').options
    expect(rest).toHaveLength(2)
    for (const o of rest) expect(o.etiquette).toBeUndefined()
  })

  it('no romance: no partner anywhere in any profile', () => {
    for (const q of quests) for (const n of Object.values(q.nodes)) if ('text' in n) expect(n.text?.raw ?? '').not.toMatch(/ハルト|ユイ/)
  })

  it('is for all profiles, meets the authoring minimums, and has its day slot', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day207.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day207-hot-night', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
