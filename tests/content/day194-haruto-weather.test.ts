// Scripted playthrough of the real day194-haruto-weather quest (content/quests/day194/haruto-weather.yaml) with QuestRunner.
// Day 194, 夜 at home (Fri 11 June; f-m only): the TV forecast for the 月見寺 trip (rain in the morning, 小雨 from before
// noon), then ハルト's call: umbrellas, 九時 at いつもの改札, the 九時十二分 各駅. Suggesting they put it off to next week
// is the slip. Repeats g-ka-question on the forecast (でしょうか). Partner +2 on every path; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day194/haruto-weather.yaml', 'utf8')
let fm: CompiledQuest
const fresh = (): StoryState => ({
  day: 194,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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

const play = (a: 0 | 1, plan: 0 | 1 | 'slip') => {
  const r = new QuestRunner(fm, fresh())
  walk(r, ['open', 'tv', 'phone', 'h_hi'])
  r.choose(a)
  walk(r, ['h_ajisai', 'h_umbrella'])
  r.choose(a)
  walk(r, ['h_umb_ok'])
  expect(nodeOf(r)).toBe('c_plan')
  if (plan === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_plan_again')
    r.choose(a)
  } else r.choose(plan)
  walk(r, ['h_time', 'h_late'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day194-haruto-weather playthrough', () => {
  it('is f-m only', () => {
    expect(SRC).toMatch(/^profiles: \[f-m\]$/m)
  })

  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, plan %s: partner +2, no flags, g-ka-question repeated', (a, plan) => {
    const r = play(a, plan)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 2 })
    expect(r.state.taughtToday).toContain('grammar:g-ka-question')
  })

  it('slip: putting it off gets a note, then only the two ways back', () => {
    const opts = choiceOf(fm, 'c_plan').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    expect(opts[2]?.effects?.relationships).toBeUndefined()
    const again = choiceOf(fm, 'c_plan_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
