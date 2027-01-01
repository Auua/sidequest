// Scripted playthrough of the real day248-konbini quest (content/quests/day248/konbini.yaml) with QuestRunner.
// Day 248, 夜 at the town konbini (Wed 4 Aug; all profiles): ice and a soda 棒アイス; a baseball parent after the final.
// Typed: how many lollies (八本). 「また来年がありますよ」 is the slip. Targets g-ni-totte, g-to-shite on all-profile
// nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day248/konbini.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 248,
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
const TARGETS = ['g-ni-totte', 'g-to-shite']

const play = (q: CompiledQuest, typed: string, team: 0 | 1 | 'slip', again: 0 | 1, till: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'walk', 'clerk_hi', 'n_ice', 'n_case'])
  expect(nodeOf(r)).toBe('count')
  for (const w of ['四本です', '二列です', '九本です', 'はい']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['woman_thanks', 'woman_team'])
  expect(nodeOf(r)).toBe('c_team')
  if (team === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_next'])
    expect(nodeOf(r)).toBe('c_team_again')
    r.choose(again)
  } else r.choose(team)
  walk(r, ['mother_last', 'mother_captain', 'clerk_back', 'woman_relief', 'clerk_manager'])
  r.choose(till)
  walk(r, [till === 0 ? 'till_first' : 'till_after', 'total', 'clerk_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day248-konbini playthrough', () => {
  it.each([
    ['八本です', 0, 0, 0],
    ['八本あります', 1, 0, 1],
    ['全部で八本です', 'slip', 0, 0],
    ['八つです', 'slip', 1, 1],
  ] as const)('typed %s, team %s / %s, till %s: the targets are taught, no flags', (typed, team, again, till) => {
    for (const q of all) {
      const r = play(q, typed, team, again, till)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ni-totte': ['mother_last', 'clerk_manager', 'close'],
      'g-to-shite': ['mother_captain', 'clerk_manager'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the count node has no branches and shows the two rows of four first', () => {
    const q = all[0]!
    const n = q.nodes.count
    if (n?.type !== 'input') throw new Error('count is not an input')
    expect(n.branches ?? []).toHaveLength(0)
    const c = q.nodes.n_case
    expect(c && 'text' in c ? JSON.stringify(c.text) : '').toContain('二列に四本ずつ')
  })

  it('slip: 「また来年」 gets a note, then only the two apologies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_team').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_team_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
