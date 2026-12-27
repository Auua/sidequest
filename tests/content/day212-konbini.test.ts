// Scripted playthrough of the real day212-konbini quest (content/quests/day212/konbini.yaml) with QuestRunner.
// Day 212, 夕方 at the town konbini (Tue 29 June, 真夏日; all profiles): dinner, 麦茶, an ice lolly and 冷却シート.
// Going ahead of the man at the front of the one queue is the slip. Typed: 温めますか？ (そのままで／大丈夫です →
// no_warm; お願いします → warm_yes). Targets g-temo, g-mae-ni (and g-yoku-amari) on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day212/konbini.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 212,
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
const TARGETS = ['g-temo', 'g-mae-ni', 'g-yoku-amari']

const play = (q: CompiledQuest, queue: 0 | 1 | 'slip', again: 0 | 1, typed: string, after: string, receipt: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'plan', 'enter', 'clerk_hi', 'n_shelf', 'n_ice', 'n_sheet', 'queue'])
  expect(nodeOf(r)).toBe('c_queue')
  if (queue === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_queue'])
    expect(nodeOf(r)).toBe('c_queue_again')
    r.choose(again)
  } else r.choose(queue)
  walk(r, ['n_turn'])
  expect(nodeOf(r)).toBe('warm')
  for (const w of ['いいです', 'はい', '温めます']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [after, 'clerk_sheet', 'total'])
  r.choose(receipt)
  walk(r, ['clerk_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day212-konbini playthrough', () => {
  it.each([
    [0, 0, 'そのままで', 'no_warm', 0],
    [1, 0, '大丈夫です', 'no_warm', 1],
    ['slip', 0, 'お願いします', 'warm_yes', 0],
    ['slip', 1, '温めてください', 'warm_yes', 1],
  ] as const)('queue %s / %s, typed %s: the targets are taught, no flags', (queue, again, typed, after, receipt) => {
    for (const q of all) {
      const r = play(q, queue, again, typed, after, receipt)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-temo': ['open', 'clerk_hi'],
      'g-mae-ni': ['n_shelf', 'clerk_sheet', 'close'],
      'g-yoku-amari': ['open', 'clerk_hi', 'n_ice'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('slip: going ahead in the queue gets a note, then only the two apologies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_queue').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_queue_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
