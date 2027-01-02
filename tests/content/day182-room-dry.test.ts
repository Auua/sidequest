// Scripted playthrough of the real day182-room-dry quest (content/quests/day182/room-dry.yaml). Day 182, 昼 at home
// (Sun 30 May; all profiles; story ruling 8; D C): the first 部屋干し with the 除湿機; the manual's 衣類乾燥 page; the
// corridor handrail is the slip (the notice); the 満水ランプ; dry by 四時. Target g-te-iru on nodes every profile sees on
// every path. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml, type Profile } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day182/room-dry.yaml', 'utf8')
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

/** where: c_where option (2 = the slip); again: c_where_again option; k: c_tank option. */
const play = (q: CompiledQuest, where: 0 | 1 | 2, again: 0 | 1, k: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'basket', 'manual_intro', 'manual1', 'manual2'])
  pick(r, 'c_where', where)
  let room = where
  if (where === 2) {
    walk(r, ['slip', 'notice'])
    pick(r, 'c_where_again', again)
    room = again
  }
  walk(r, [room === 0 ? 'hang_room' : 'hang_bath', 'wait', 'lamp'])
  pick(r, 'c_tank', k)
  walk(r, ['restart', 'dry', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.taughtToday).toContain('grammar:g-te-iru')
}

describe('day182-room-dry playthrough', () => {
  for (const p of ALL_PROFILES)
    for (const [where, again, k] of [
      [0, 0, 0],
      [1, 0, 1],
      [2, 0, 1],
      [2, 1, 0],
    ] as const)
      it(`${p}: where ${where}${where === 2 ? ` (again ${again})` : ''}, tank ${k}`, () => play(quests[p], where, again, k))

  it('the slip: only the corridor handrail has an etiquette note; the notice is the management company’s', () => {
    const q = quests['f-m']
    const opts = choiceOf(q, 'c_where').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('廊下の手すり')
    expect(choiceOf(q, 'c_where_again').options).toHaveLength(2)
    expect(lineOf(q, 'notice').text.raw).toMatch(/共用廊下は、避難通路です。.*みどり管理/)
  })

  it('g-te-iru on base lines every profile sees', () => {
    taughtEverywhere(['open', 'wait', 'lamp', 'dry', 'close'], 'g-te-iru')
    const q = quests['m-f']
    expect(lineOf(q, 'wait').text.raw).toMatch(/まだ静かに動いている.*まだ乾いていない/)
    expect(lineOf(q, 'lamp').text.raw).toContain('止まっている')
  })

  it('the manual: written style, mode, lamp, tank, outlet', () => {
    const q = quests['m-m']
    expect(lineOf(q, 'manual1').text.raw).toMatch(/衣類乾燥モード.*吹き出し口.*てください/)
    expect(lineOf(q, 'manual2').text.raw).toMatch(/満水ランプが点灯し、運転が自動で停止します.*ふさがないでください/)
    expect(lineOf(q, 'basket').text.raw).toContain('部屋干し用の洗剤')
  })

  it('meets the authoring minimums', minimums)

  it('day182.yaml: 部屋干し at 昼, 藤井さん at 夕方, 母 at 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day182.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day182-room-dry', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
