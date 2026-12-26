// Scripted playthrough of the real day173-haruto-plan quest (content/quests/day173/haruto-plan.yaml) with QuestRunner.
// Day 173, 夜 at home (Fri 21 May; f-m only): ハルト calls about the demo and suggests a June day trip to 月見寺 for
// the 紫陽花 (Sat 12 June, nothing booked). Answering with the rainy season first is the slip. No target (ruling 9),
// no flags, no typed answers; partner +1 on the demo reply and on the warm reply to his plan.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day173/haruto-plan.yaml', 'utf8')
let fm: CompiledQuest
const fresh = (): StoryState => ({
  day: 173,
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

const play = (react: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(fm, fresh())
  walk(r, ['open', 'h_hi'])
  expect(nodeOf(r)).toBe('demo')
  r.choose(a)
  walk(r, ['h_good', 'h_poster', 'h_ajisai'])
  expect(nodeOf(r)).toBe('react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['h_when'])
  expect(nodeOf(r)).toBe('when')
  r.choose(a)
  walk(r, ['h_plan', 'h_umbrella'])
  expect(nodeOf(r)).toBe('umbrella')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day173-haruto-plan playthrough', () => {
  it('is f-m only', () => {
    expect(SRC).toContain('profiles: [f-m]')
  })

  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('react %s, choices %s: partner +2, no flags', (react, a) => {
    const r = play(react, a)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships.partner).toBe(2)
  })

  it('the plan: 月見寺, 紫陽花, Sat 12 June, nothing booked', () => {
    const text = (id: string) => {
      const n = fm.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.raw
    }
    expect(text('h_ajisai')).toContain('紫陽花')
    expect(text('h_when')).toContain('十二日')
    expect(text('h_plan')).toContain('まだ何も予約してない')
  })

  it('slip: the rainy-season reply gets a note, then only the two warm replies', () => {
    const opts = choiceOf(fm, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    expect(opts[2]?.effects).toBeUndefined()
    const again = choiceOf(fm, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
