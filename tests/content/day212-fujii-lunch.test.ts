// Scripted playthrough of the real day212-fujii-lunch quest (content/quests/day212/fujii-lunch.yaml) with QuestRunner.
// Day 212, 昼 in the office 休憩室 (Tue 29 June, the first 真夏日; all profiles): 藤井さん quiet the day before her
// 試用期間 ends; the player keeps 部長's confidence. Asking about the result within earshot is the slip. Targets
// g-yoku-amari, g-temo and g-mae-ni on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day212/fujii-lunch.yaml', 'utf8')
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
const TARGETS = ['g-yoku-amari', 'g-temo', 'g-mae-ni']

const play = (q: CompiledQuest, open: 0 | 1 | 'slip', again: 0 | 1, support: 0 | 1 | 2) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_fujii', 'n_next'])
  expect(nodeOf(r)).toBe('c_open')
  if (open === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_result'])
    expect(nodeOf(r)).toBe('c_open_again')
    r.choose(again)
  } else r.choose(open)
  walk(r, ['f_appetite', 'f_result', 'f_worry', 'f_before', 'n_secret'])
  expect(nodeOf(r)).toBe('c_support')
  r.choose(support)
  walk(r, ['f_sleep', 'suzuki_tea', 'n_eat', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day212-fujii-lunch playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 2],
    ['slip', 1, 0],
  ] as const)('open %s / %s / support %s: the targets are taught, no flags', (open, again, support) => {
    for (const q of all) {
      const r = play(q, open, again, support)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-yoku-amari': ['n_fujii', 'f_sleep'],
      'g-temo': ['f_appetite', 'f_worry'],
      'g-mae-ni': ['f_before', 'close'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the player never mentions 本配属 or 部長 to 藤井さん', () => {
    const raw = parseQuestYaml(SRC)
    for (const id of ['c_open', 'c_open_again', 'c_support']) {
      const n = raw.nodes[id]
      if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
      expect(n.options.length).toBeGreaterThan(1)
      for (const o of n.options) expect(o.text).not.toMatch(/本配属|部長/)
    }
  })

  it('slip: asking about the result within earshot gets a note, then only the two kind openers', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_open').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_open_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
