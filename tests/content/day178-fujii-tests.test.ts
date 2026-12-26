// Scripted playthrough of the real day178-fujii-tests quest (content/quests/day178/fujii-tests.yaml) with QuestRunner.
// Day 178, 昼 at the office (Wed 26 May; all profiles): 藤井さん writes her first tests for the waiting count before the
// code exists (テストファースト); typed: 二人 (three waiting, one declines). Letting her use real customer data is the
// slip. Targets g-to-iimasu and g-tewa-ikenai on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day178/fujii-tests.yaml', 'utf8')
const TARGETS = ['g-to-iimasu', 'g-tewa-ikenai']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 178,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, a: 0 | 1, data: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_hi', 'takahashi_first'])
  r.choose(a)
  walk(r, ['fujii_list', 'fujii_q'])
  expect(nodeOf(r)).toBe('count_q')
  expect(r.submit('三人')).toEqual({ correct: false })
  expect(r.submit('一人')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_two', 'fujii_data'])
  expect(nodeOf(r)).toBe('c_data')
  if (data === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_data_again')
    r.choose(a)
  } else r.choose(data)
  walk(r, ['fujii_memo', 'fujii_zero'])
  r.choose(a)
  walk(r, ['takahashi_ask', 'suzuki', 'fujii_said', 'run', 'fujii_red', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day178-fujii-tests playthrough', () => {
  it.each([
    [0, 0, '二人'],
    [1, 1, '二人です'],
    [0, 'slip', '一人辞退したから、二人'],
    [1, 'slip', 'ふたりになる'],
  ] as const)('choices %s, data %s, typed %s: all targets taught, no flags', (a, data, typed) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, data, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-iimasu': ['takahashi_first', 'fujii_said'],
      'g-tewa-ikenai': ['fujii_data', 'fujii_memo'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: saying a little real data is fine gets a note, then only the two ways of putting it right', () => {
    const opts = choiceOf(fm, 'c_data').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_data_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
