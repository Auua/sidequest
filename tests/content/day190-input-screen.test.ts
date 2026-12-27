// Scripted playthrough of the real day190-input-screen quest (content/quests/day190/input-screen.yaml) with QuestRunner.
// Day 190, 昼 at the office (Mon 7 June; all profiles): 井上さん's input screen, 藤井さん's tests first; three red (phone
// number with hyphens, a long name cut off, 人数 ０ saved). Typed: what must give an error in the number box (ゼロ;
// branches マイナス, empty / not a number, too many). "Cut off is fine" is the slip. Targets g-sugiru and g-naide on
// all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day190/input-screen.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 190,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

type Name = 0 | 1 | 'slip0' | 'slip1'
const play = (q: CompiledQuest, name: Name, typed: string, after: string[], plan: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_morning', 'screen', 'tests', 'fujii_hyphen', 'fujii_name'])
  expect(nodeOf(r)).toBe('c_name')
  let pick: 0 | 1
  if (name === 'slip0' || name === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_name_again')
    pick = name === 'slip0' ? 0 : 1
  } else pick = name
  r.choose(pick)
  if (pick === 1) walk(r, ['fujii_two'])
  walk(r, ['takahashi_fix'])
  expect(nodeOf(r)).toBe('zero_q')
  for (const w of ['一人', '二人', '大丈夫']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [...after, 'fujii_zero'])
  r.choose(plan)
  walk(r, ['plan_line', 'suzuki_ask', 'suzuki_reply', 'takahashi_heat', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day190-input-screen playthrough', () => {
  it.each([
    [0, 'ゼロ', [], 0],
    [1, '0人', [], 1],
    ['slip0', 'ゼロ以下', [], 0],
    ['slip1', 'マイナス', ['zero_minus'], 1],
    [0, '何も入れない時', ['zero_empty'], 1],
    [1, '多すぎる時', ['zero_many'], 0],
  ] as const)('name %s, typed %s: both targets taught, no flags', (name, typed, after, plan) => {
    for (const q of all) {
      const r = play(q, name, typed, [...after], plan)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-sugiru', 'g-naide']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes with no variants', () => {
    const where: Record<string, string[]> = {
      'g-sugiru': ['fujii_name', 'takahashi_fix', 'zero_many'],
      'g-naide': ['fujii_hyphen', 'plan_line', 'suzuki_ask'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
  })

  it('slip: a name cut off gets a note, then only the two real fixes', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_name').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_name_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
