// Scripted playthrough of the real day182-fujii-visit quest (content/quests/day182/fujii-visit.yaml). Day 182, 夕方 at
// home (Sun 30 May; all profiles; story ruling 8; C): 藤井さん's washing since Thursday; blaming how she dries it is the
// slip; そうですね about the early 梅雨入り; she sees the 除湿機; the player lends it for the night (the coin laundry was
// full this morning). Targets g-shi and g-sou-desune on nodes every profile sees on every path. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day182/fujii-visit.yaml', 'utf8')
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
  day: 182,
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

/** react: c_react option (2 = the slip); again: c_react_again; help: c_help (1 → the laundry first); k: both-fine; buy: c_buy. */
const play = (q: CompiledQuest, react: 0 | 1 | 2, again: 0 | 1, help: 0 | 1, k: 0 | 1, buy: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_hi', 'fujii_wash'])
  pick(r, 'c_react', react)
  if (react === 2) {
    walk(r, ['slip'])
    pick(r, 'c_react_again', again)
  }
  walk(r, ['fujii_bad'])
  pick(r, 'c_rain', k)
  walk(r, ['fujii_sou', 'fujii_sees', 'fujii_wow'])
  pick(r, 'c_help', help)
  if (help === 1) {
    walk(r, ['fujii_laundry'])
    pick(r, 'c_help_again', k)
  }
  walk(r, ['fujii_lend'])
  pick(r, 'c_lend', k)
  walk(r, ['fujii_thanks', 'downstairs', 'fujii_room', 'fujii_buy'])
  pick(r, 'c_buy', buy)
  walk(r, [buy === 0 ? 'fujii_shop' : 'fujii_try', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-shi')
  expect(r.state.taughtToday).toContain('grammar:g-sou-desune')
}

describe('day182-fujii-visit playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [react, again, help, k, buy] of [
      [0, 0, 0, 0, 0],
      [1, 0, 1, 1, 1],
      [2, 0, 1, 0, 0],
      [2, 1, 0, 1, 1],
    ] as const)
      it(`${p}: react ${react}${react === 2 ? ` (again ${again})` : ''}, help ${help}, buy ${buy}`, () => play(quests[p], react, again, help, k, buy))

  it('the slip: only blaming her has an etiquette note; every help path ends in the loan', () => {
    const q = quests['f-f']
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('干し方が悪い')
    expect(choiceOf(q, 'c_react_again').options).toHaveLength(2)
    for (const o of choiceOf(q, 'c_help_again').options) expect(o.next).toBe('fujii_lend')
  })

  it('targets on base lines every profile sees', () => {
    taughtEverywhere(['fujii_wash', 'fujii_wow'], 'g-shi')
    taughtEverywhere(['fujii_sou', 'fujii_try'], 'g-sou-desune')
    const q = quests['m-m']
    expect(lineOf(q, 'fujii_wash').text.raw).toMatch(/足りないし、.*乾いていないし/)
    expect(lineOf(q, 'fujii_wow').text.raw).toMatch(/静かだし、.*乾いているし/)
    expect(lineOf(q, 'fujii_sou').text.raw.startsWith('そうですね。')).toBe(true)
  })

  it('canon: 206, the yellow boots, back tomorrow evening', () => {
    const q = quests['m-f']
    expect(lineOf(q, 'downstairs').text.raw).toMatch(/二〇六号室.*黄色い水玉の長靴/)
    expect(lineOf(q, 'fujii_thanks').text.raw).toContain('明日、仕事から帰ったら')
    expect(lineOf(q, 'fujii_sou').text.raw).toContain('仙台')
  })

  it('meets the authoring minimums', minimums)

  it('day182.yaml: 藤井さん at 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day182.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day182-fujii-visit', location: 'home', time: '夕方' })
  })
})
