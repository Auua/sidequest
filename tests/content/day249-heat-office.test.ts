// Scripted playthrough of the real day249-heat-office quest (content/quests/day249/heat-office.yaml) with QuestRunner.
// Day 249, 昼 at the office (Thu 5 Aug; all profiles): the hottest day; the room heats up all afternoon; 総務's mail and
// 部長 ends the day at five. Turning the panel down without asking is the slip. Targets g-ippou-da, g-sono-tame-ni on
// all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day249/heat-office.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 249,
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
const TARGETS = ['g-ippou-da', 'g-sono-tame-ni']

const play = (q: CompiledQuest, cool: 0 | 1 | 'slip', again: 0 | 1, end: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_one', 'n_up', 'suzuki_broken', 'takahashi_panel'])
  expect(nodeOf(r)).toBe('c_cool')
  let pick: 0 | 1
  if (cool === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_temp', 'takahashi_slip'])
    expect(nodeOf(r)).toBe('c_cool_again')
    r.choose(again)
    pick = again
  } else {
    r.choose(cool)
    pick = cool
  }
  walk(r, [pick === 0 ? 'n_blind' : 'n_tea', 'mail', 'bucho_decide', 'bucho_water', 'n_plan', 'n_break', 'fujii_tea', 'suzuki_tea', 'n_five'])
  r.choose(end)
  walk(r, ['bucho_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day249-heat-office playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('cool %s / %s, end %s: the targets are taught, no flags', (cool, again, end) => {
    for (const q of all) {
      const r = play(q, cool, again, end)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ippou-da': ['n_up', 'takahashi_panel', 'close'],
      'g-sono-tame-ni': ['mail', 'n_plan'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('部長 ends the day at five, an hour before 定時', () => {
    const n = all[0]!.nodes.bucho_decide
    const t = n && 'text' in n ? JSON.stringify(n.text) : ''
    expect(t).toContain('五時で終わり')
    expect(t).toContain('一時間早い')
  })

  it('slip: turning the panel down gets a note, then only the two remaining options', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_cool').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_cool_again').options
    expect(again).toHaveLength(2)
    expect(again.map((o) => o.next)).toEqual(['n_blind', 'n_tea'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
