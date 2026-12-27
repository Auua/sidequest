// Scripted playthrough of the real day206-sato quest (content/quests/day206/sato.yaml) with QuestRunner.
// Day 206, 夜 (Wed 23 June; all profiles): 佐藤さん back from two nights at 美和's (a summer cold); 蓮くん watered her
// ミニトマト and the first one turned red; Saturday's 夏越の祓 with 蓮くん: 十時半 at the entrance, walking to the shrine;
// the ume to the freezer. Keeping away for fear of the cold is the slip. Targets g-aida-ni, g-dakedo and g-saichuu on
// all-profile nodes with no variants; sato +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day206/sato.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-aida-ni': ['sato_tomato', 'photo', 'sato_ume'],
  'g-dakedo': ['sato_dakedo', 'sato_dakedo2'],
  'g-saichuu': ['sato_photo'],
}
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 206,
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

type P = 0 | 1
const play = (q: CompiledQuest, why: P, cold: P | 'slip', photo: P, what: P, invite: P, ume: P) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_back'])
  r.choose(why)
  walk(r, ['sato_cold'])
  expect(nodeOf(r)).toBe('c_cold')
  if (cold === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_cold'])
    expect(nodeOf(r)).toBe('c_cold_again')
    r.choose(0)
  } else r.choose(cold)
  walk(r, ['sato_dakedo', 'sato_tomato', 'sato_photo', 'photo'])
  r.choose(photo)
  walk(r, ['sato_shrine'])
  r.choose(what)
  walk(r, ['sato_explain', 'sato_dakedo2', 'sato_invite'])
  r.choose(invite)
  walk(r, ['sato_time', 'sato_ume'])
  r.choose(ume)
  walk(r, ['sato_freeze', 'sato_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day206-sato playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1, 1],
    [0, 'slip', 1, 0, 1, 0],
  ] as const)('why %s, cold %s, photo %s, what %s, invite %s, ume %s: targets taught; sato +1; no flags', (why, cold, photo, what, invite, ume) => {
    for (const q of quests) {
      const r = play(q, why, cold, photo, what, invite, ume)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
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
    const opts = choiceOf(q, 'c_cold').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const rest = choiceOf(q, 'c_cold_again').options
    expect(rest).toHaveLength(2)
    for (const o of rest) expect(o.etiquette).toBeUndefined()
  })

  it('canon: Saturday 十時半 at the entrance, the shrine near the station, the freezer; no partner', () => {
    const all = Object.values(quests[0]!.nodes).map((n) => ('text' in n ? (n.text?.raw ?? '') : '')).join('')
    for (const s of ['十時半', '入り口', '駅の近くの神社', '茅の輪', '冷凍庫', '蓮くん']) expect(all).toContain(s)
    for (const q of quests) for (const n of Object.values(q.nodes)) if ('text' in n) expect(n.text?.raw ?? '').not.toMatch(/ハルト|ユイ/)
  })

  it('is for all profiles, meets the authoring minimums, and has its day slot', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day206.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day206-sato', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
