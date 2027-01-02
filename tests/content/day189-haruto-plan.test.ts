// Scripted playthrough of the real day189-haruto-plan quest (content/quests/day189/haruto-plan.yaml) with QuestRunner.
// Day 189, 夜 at home (Sun 6 June; f-m only): ハルト's call with the trains for 月見寺 on Sat 12 June: the 九時十二分
// 各駅停車, 九時 at いつもの改札; brushing off his research is the slip; the そば屋 for lunch; the umbrella (相合傘).
// Repeats g-oki-ni and g-doko-ka. Partner +1 at c_meet (or c_meet_again), +1 more for the shared umbrella. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day189/haruto-plan.yaml', 'utf8')
let fm: CompiledQuest
const fresh = (): StoryState => ({
  day: 189,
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

const play = (a: 0 | 1, meet: 0 | 1 | 'slip', umb: 0 | 1) => {
  const r = new QuestRunner(fm, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_trains', 'h_meet'])
  expect(nodeOf(r)).toBe('c_meet')
  if (meet === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_meet_again')
    r.choose(a)
  } else r.choose(meet)
  walk(r, ['h_next', 'h_news', 'h_soba'])
  r.choose(a)
  walk(r, ['h_where'])
  r.choose(a)
  walk(r, ['h_ok'])
  r.choose(umb)
  walk(r, [umb === 0 ? 'h_check' : 'h_aiai', 'h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day189-haruto-plan playthrough', () => {
  it('is an f-m quest', () => {
    expect(SRC).toContain('profiles: [f-m]')
  })

  it.each([
    [0, 0, 0, 1],
    [1, 1, 1, 2],
    [0, 'slip', 1, 2],
    [1, 'slip', 0, 1],
  ] as const)('choices %s, meet %s, umbrella %s: partner +%s, repeats taught, no flags', (a, meet, umb, partner) => {
    const r = play(a, meet, umb)
    expect(r.state.relationships.partner).toBe(partner)
    expect(r.state.flags).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-oki-ni')
    expect(r.state.taughtToday).toContain('grammar:g-doko-ka')
  })

  it('slip: brushing off his research gets a note, then only the two warm replies', () => {
    const opts = choiceOf(fm, 'c_meet').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    expect(opts[2]?.effects).toBeUndefined()
    const again = choiceOf(fm, 'c_meet_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
