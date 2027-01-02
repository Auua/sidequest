// Scripted playthrough of the real day174-rain-gear quest (content/quests/day174/rain-gear.yaml) with QuestRunner.
// Day 174, 昼 at 駅前の商店街 (Sat 22 May; all profiles): rainy-season shopping with 藤井さん — a raincoat for cycling,
// yellow polka-dot boots (calling them childish is the slip), 除湿剤 for the player's 押し入れ (typed quantity: the
// three-pack → p_three; one, two or two packs are branches). Targets g-ppoi, g-muki, g-zu-ni-wa-irarenai on
// all-profile nodes with no variants, on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day174/rain-gear.yaml', 'utf8')
const TARGETS = ['g-ppoi', 'g-muki', 'g-zu-ni-wa-irarenai']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 174,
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
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', a: 0 | 1, answer: string, paid: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hot', 'f_need', 'corner', 'tenin_hi', 'f_ask', 't_coat', 't_poncho', 'f_coat', 'boots'])
  expect(nodeOf(r)).toBe('react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['f_zuni', 't_size', 'me'])
  expect(nodeOf(r)).toBe('ask')
  r.choose(a)
  walk(r, ['t_jo'])
  expect(nodeOf(r)).toBe('type_q')
  for (const no of ['はい', 'どれでも', 'おすすめは？']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [paid, 'f_forget', 't_umbrella', 'f_news', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day174-rain-gear playthrough', () => {
  it.each([
    [0, 0, '三個パックをください', 'p_three'],
    [1, 1, '三つください', 'p_three'],
    ['slip', 0, '一個ください', 'p_one'],
    ['slip', 1, '二つください', 'p_two'],
    [0, 1, '三個パックを二つください', 'p_six'],
  ] as const)('react %s, choices %s, typed %s → %s: all three targets taught on every profile, no flags', (react, a, answer, paid) => {
    for (const q of all) {
      const r = play(q, react, a, answer, paid)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    const where: Record<string, string[]> = {
      'g-ppoi': ['open', 'f_forget'],
      'g-muki': ['t_coat', 't_poncho', 'f_coat', 't_jo'],
      'g-zu-ni-wa-irarenai': ['f_zuni', 'close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('typed quantity: the three-pack is accepted; one, two and two packs branch', () => {
    const n = inputOf(all[0]!, 'type_q')
    expect(n.next).toBe('p_three')
    expect(n.branches?.map((b) => b.next)).toEqual(['p_one', 'p_two', 'p_six'])
    expect(n.text.raw).toContain('三個パックだと五百円')
  })

  it('slip: calling the boots childish gets a note, then only the two kind replies', () => {
    const opts = choiceOf(all[0]!, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the firefly news is only mentioned: no evening plan is fixed', () => {
    const n = all[0]?.nodes.f_news
    if (n?.type !== 'line') throw new Error('f_news is not a line')
    expect(n.text.raw).toContain('七時半')
    expect(n.next).toBe('close')
  })
})
