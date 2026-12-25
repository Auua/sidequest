// Scripted playthrough of the real day142-konbini quest (content/quests/day142/konbini.yaml).
// Day 142, 夜 at the town konbini (Tue 20 Apr; all profiles): after overtime; the first 新茶 (news 142); snacks for
// tomorrow's study group; ordering while on the phone is the slip; the counter order (typed: 肉まんを一つと、からあげを
// 一つください). Bring-back: g-wo-kudasai. No flags.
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 142,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
const lineText = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const SRC = readFileSync('content/quests/day142/konbini.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

describe('day142-konbini playthrough', () => {
  it.each([
    [0, '肉まんを一つと、からあげを一つください'],
    [1, 'からあげと肉まんを一つずつお願いします'],
    [2, '肉まん一つと、からあげ一つください'],
  ] as const)('call %i, typed %s → the end; g-wo-kudasai taught, no flags', (call, order) => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'tea_pop', 'tea_think'])
    r.choose(call % 2)
    walk(r, ['snacks'])
    r.choose(call % 2)
    walk(r, ['queue'])
    expect(nodeOf(r)).toBe('call_pick')
    r.choose(call)
    if (call === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['call_slip'])
      expect(nodeOf(r)).toBe('call_again')
      r.choose(1)
    }
    walk(r, ['man_order', 'my_think'])
    expect(nodeOf(r)).toBe('order_q')
    expect(r.submit('肉まんを一つください')).toEqual({ correct: false })
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit(order)).toEqual({ correct: true })
    walk(r, ['clerk_repeat', 'clerk_tea', 'clerk_bag'])
    r.choose(call % 2)
    walk(r, ['bag_line', 'outside', 'suzuki'])
    r.choose(call % 2)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-wo-kudasai')
  })

  it('slip: one etiquette option; the retry offers only hanging up', () => {
    const pick = quest.nodes.call_pick
    const again = quest.nodes.call_again
    if (pick?.type !== 'choice' || again?.type !== 'choice') throw new Error('not choices')
    expect(pick.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(pick.options[2]?.text.raw).toContain('話しながら')
    expect(again.options).toHaveLength(2)
    for (const o of again.options) expect(o.text.raw).toContain('切る')
  })

  it('every profile: Nを［数］ください on shared lines; the 新茶 is in', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const id of ['man_order', 'clerk_repeat', 'bag_line']) expect(teachIds(q, id), `${p} ${id}`).toContain('grammar:g-wo-kudasai')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    expect(lineText(quest, 'man_order')).toContain('からあげを二つください')
    expect(lineText(quest, 'clerk_repeat')).toContain('肉まんを一つと、からあげを一つください')
    expect(lineText(quest, 'bag_line')).toContain('袋を一枚ください')
    expect(lineText(quest, 'tea_pop')).toContain('新茶')
  }, 60000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day142.yaml: konbini 夜 after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day142.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day142-konbini', location: 'konbini', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
