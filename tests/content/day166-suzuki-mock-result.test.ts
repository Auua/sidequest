// Scripted playthrough of the real day166-suzuki-mock-result quest (content/quests/day166/suzuki-mock-result.yaml) with
// QuestRunner. Day 166, 夕方 at the office (Fri 14 May; all profiles): 鈴木さん's mock exam (七十二点, pass line 七十点);
// reading the score out loud is the slip; 高橋さん failed his first cloud exam too. Targets g-hodo-nai, g-wa-ga-wa,
// g-sae-de-sae on all-profile lines with no variants. No flags, no typed answers.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day166/suzuki-mock-result.yaml', 'utf8')
const TARGETS = ['g-hodo-nai', 'g-wa-ga-wa', 'g-sae-de-sae']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 166,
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
  mf = await compileFixture(SRC, 'm-f')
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

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura', 's_come', 'result'])
  expect(nodeOf(r)).toBe('react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['s_hodo', 's_wawa', 's_why', 't_pass', 't_good'])
  expect(nodeOf(r)).toBe('ask')
  r.choose(a)
  walk(r, ['t_saeba', 't_hodo', 't_confess', 's_sae', 't_lucky'])
  expect(nodeOf(r)).toBe('plan')
  r.choose(a)
  walk(r, ['s_plan', 'f_in', 's_fujii', 'close', 'nakamura_go'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day166-suzuki-mock-result playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('react %s, choices %s: all three targets taught on every profile, no flags', (react, a) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, react, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees, and the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-hodo-nai': ['s_hodo', 't_hodo'],
      'g-wa-ga-wa': ['s_wawa', 's_why', 'close'],
      'g-sae-de-sae': ['s_why', 's_sae'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('the score: 七十二点 against a pass line of 七十点', () => {
    const n = fm.nodes.result
    if (n?.type !== 'line') throw new Error('result is not a line')
    expect(n.text.raw).toContain('七十二点')
    expect(n.text.raw).toContain('合格ライン：七十点')
  })

  it('slip: reading the score out loud gets a note, then only the two quiet replies', () => {
    const opts = choiceOf(fm, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
