// Scripted playthrough of the real day144-haruto-line quest (content/quests/day144/haruto-line.yaml).
// Day 144, 夜 at home (Thu 22 Apr; f-m only, phone): ハルト looked round the 駅ビル and couldn't decide on the 手土産;
// per gw_temiyage (sake → 父's dry sake; sweets or unset → おばあちゃん's sweets) she tells him what they like and
// suggests the デパート's 地元の名店 corner; the most expensive one is the slip; Sunday 十二時 at the 地下一階. No target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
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
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 144,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day144/haruto-line.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const tail = (r: QuestRunner, pick: number) => {
  walk(r, ['h_where'])
  r.choose(pick)
  walk(r, ['h_good'])
  r.choose(pick)
  walk(r, ['h_sun'])
  r.choose(pick)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.relationships).toEqual({ partner: 1 })
  expect(r.state.taughtToday.filter((t) => t.startsWith('grammar:'))).toEqual([])
}

describe('day144-haruto-line playthrough', () => {
  it.each([0, 1])("gw_temiyage = sake, pick %i: 父's dry sake, then Sunday 十二時", (pick) => {
    const r = new QuestRunner(quest, fresh({ gw_temiyage: 'sake' }))
    walk(r, ['open', 'h_ekibiru', 'h_sake'])
    r.choose(pick)
    walk(r, ['h_sake_ok'])
    tail(r, pick)
    expect(r.state.flags).toEqual({ gw_temiyage: 'sake' })
  })

  it.each([
    [{ gw_temiyage: 'sweets' }, 0],
    [{}, 1],
  ] as const)("gw_temiyage %o (unset → sweets), pick %i: おばあちゃん's sweets", (flags, pick) => {
    const r = new QuestRunner(quest, fresh(flags))
    walk(r, ['open', 'h_ekibiru', 'h_sweets'])
    r.choose(pick)
    walk(r, ['h_sweets_ok'])
    tail(r, pick)
    expect(r.state.flags).toEqual(flags)
  })

  it("slip: the most expensive one gets a note and ハルト's doubt, then only the two shops", () => {
    const opts = choiceOf(quest, 'suggest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('いちばん高い')
    const r = new QuestRunner({ ...quest, start: 'suggest' }, fresh())
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_price'])
    expect(nodeOf(r)).toBe('suggest_again')
    expect(choiceOf(quest, 'suggest_again').options).toHaveLength(2)
    r.choose(0)
    expect(nodeOf(r)).toBe('h_good')
  })

  it('canon in the text: 駅ビル not decided, the 地元の名店 corner, Sunday 十二時 at the 地下一階', () => {
    expect(lineOf(quest, 'h_ekibiru').text.raw).toContain('決められなかった')
    expect(lineOf(quest, 'h_sake_ok').text.raw).toContain('辛口')
    expect(choiceOf(quest, 'suggest').options[0]?.text.raw).toContain('地元の名店')
    expect(lineOf(quest, 'h_sun').text.raw).toContain('十二時に、デパートの地下一階で')
    expect(lineOf(quest, 'close').text.raw).toContain('二十五日')
  })

  it('f-m only, phone, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day144.yaml: haruto-line is the second slot, home 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day144.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day144-haruto-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
