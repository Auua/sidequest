// Scripted playthrough of the real day181-konbini quest (content/quests/day181/konbini.yaml). Day 181, 夜 at the town
// konbini (Sat 29 May; all profiles; story ruling 7; C T): milk and 部屋干し用の洗剤 in the rain; the dripping umbrella is
// the slip; the typed question (plain 洗剤 → a branch where the clerk asks which); the last one; the 除湿機's tank.
// Targets g-tara-ta and g-mieru-kikoeru on nodes every profile sees on every path. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day181/konbini.yaml', 'utf8')
const quests = {} as Record<Profile, CompiledQuest>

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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const fresh = (): StoryState => ({
  day: 181,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
/** Picks a choice; if it is an etiquette slip, passes the feedback. */
const pick = (r: QuestRunner, at: string, i: number) => {
  expect(nodeOf(r)).toBe(at)
  r.choose(i)
  if (r.view().kind === 'feedback') r.advance()
}

beforeAll(async () => {
  for (const p of ALL_PROFILES) quests[p] = await compileFixture(SRC, p)
}, 120000)

/** The target is taught on base nodes (no variants) in every profile. */
const taughtEverywhere = (ids: string[], g: string) => {
  const src = parseQuestYaml(SRC)
  for (const id of ids) {
    const n = src.nodes[id]
    expect(n && 'variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) expect(lineOf(quests[p], id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
  }
}

const minimums = () => {
  for (const p of ALL_PROFILES) {
    const nodes = Object.values(quests[p].nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(Object.values(quests[p].nodes).some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }
}

const ASK = '部屋干し用の洗剤はありますか'

/** um: c_umbrella option (2 = the slip); again: c_umbrella_again option; ask: the typed answer; k: both-fine choices. */
const play = (q: CompiledQuest, um: 0 | 1 | 2, again: 0 | 1, ask: string, branch: boolean, k: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'plan', 'outside', 'entrance'])
  pick(r, 'c_umbrella', um)
  if (um === 2) {
    walk(r, ['slip'])
    pick(r, 'c_umbrella_again', again)
  }
  walk(r, ['inside', 'shelf'])
  expect(nodeOf(r)).toBe('ask')
  expect(r.submit(ask).correct).toBe(true)
  if (branch) walk(r, ['clerk_which'])
  walk(r, ['clerk_where', 'last_one', 'till'])
  pick(r, 'c_bag', k)
  walk(r, ['clerk_rain'])
  pick(r, 'c_reply', k)
  walk(r, ['way_home', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-tara-ta')
  expect(r.state.taughtToday).toContain('grammar:g-mieru-kikoeru')
}

describe('day181-konbini playthrough', () => {
  for (const p of ALL_PROFILES) {
    it(`${p}: bagged umbrella, the drilled question`, () => play(quests[p], 0, 0, ASK, false, 0))
    it(`${p}: umbrella stand, 探している form`, () => play(quests[p], 1, 0, '部屋干し用の洗剤を探しているんですが', false, 1))
    it(`${p}: the slip, then plain 洗剤 (branch)`, () => play(quests[p], 2, 1, '洗剤はありますか', true, 0))
    it(`${p}: the slip, then the bag`, () => play(quests[p], 2, 0, 'すみません、部屋干し用はどこですか', false, 1))
  }

  it('the typed question: misses and the reveal', () => {
    const r = new QuestRunner(quests['f-m'], fresh())
    walk(r, ['open', 'plan', 'outside', 'entrance'])
    pick(r, 'c_umbrella', 0)
    walk(r, ['inside', 'shelf'])
    for (const bad of ['牛乳はありますか', 'はい', '部屋干し用の洗剤はいくらですか', '傘袋はありますか']) expect(r.submit(bad).correct, bad).toBe(false)
    r.advance()
    expect(nodeOf(r)).toBe('clerk_where')
  })

  it('the slip: only walking in with the wet umbrella has an etiquette note', () => {
    const opts = choiceOf(quests['m-f'], 'c_umbrella').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ぬれた傘のまま')
    expect(choiceOf(quests['m-f'], 'c_umbrella_again').options).toHaveLength(2)
  })

  it('targets on base lines every profile sees', () => {
    taughtEverywhere(['open', 'outside', 'last_one', 'close'], 'g-tara-ta')
    taughtEverywhere(['open', 'outside', 'way_home'], 'g-mieru-kikoeru')
    const q = quests['f-f']
    expect(lineOf(q, 'outside').text.raw).toMatch(/外に出たら.*強くなっていた/)
    expect(lineOf(q, 'open').text.raw).toContain('雨の音が聞こえる')
    expect(lineOf(q, 'outside').text.raw).toContain('明かりが見える')
  })

  it('canon: 梅雨入り today; the last one; ¥656', () => {
    const q = quests['m-m']
    expect(lineOf(q, 'inside').text.raw).toContain('梅雨入り')
    expect(lineOf(q, 'last_one').text.raw).toContain('最後の一つ')
    expect(lineOf(q, 'till').text.raw).toContain('六百五十六円')
  })

  it('meets the authoring minimums', minimums)

  it('day181.yaml: 佐藤さん at 夕方, the konbini at 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day181.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day181-sato-ume')
    expect(day.slots[i + 1]).toEqual({ quest: 'day181-konbini', location: 'konbini', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
