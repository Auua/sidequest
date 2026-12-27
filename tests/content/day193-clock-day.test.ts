// Scripted playthrough of the real day193-clock-day quest (content/quests/day193/clock-day.yaml) with QuestRunner.
// Day 193, 昼 at the office (Thu 10 June, 時の記念日; all profiles): 部長's wind-up watch (his father's gift when he
// joined); typed: it is one minute fast against the PC clock. Calling it a bother is the slip. Targets g-kai-dai and
// g-renyoukei-meishi on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day193/clock-day.yaml', 'utf8')
const TARGETS = ['g-kai-dai', 'g-renyoukei-meishi']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 193,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', a: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_news', 'buchou_saw', 'n_wind', 'suzuki_ask', 'buchou_gift', 'buchou_compare', 'watches'])
  expect(nodeOf(r)).toBe('diff_q')
  for (const wrong of ['一分遅れています', '二分です', 'ぴったりです']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['buchou_forgot'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['buchou_team', 'suzuki_watch', 'takahashi_watch', 'buchou_tease', 'takahashi_laugh', 'fujii_phone', 'nakamura_wall'])
  walk(r, ['buchou_wall', 'n_set', 'buchou_home', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day193-clock-day playthrough', () => {
  it.each([
    [0, 0, '一分進んでいます'],
    [1, 1, '一分です'],
    ['slip', 0, '部長の時計が一分早いです'],
    ['slip', 1, '一分ずれています'],
  ] as const)('react %s, again %s, typed %s: both targets taught, no flags', (react, a, typed) => {
    for (const q of quests) {
      const r = play(q, react, a, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-kai-dai': ['buchou_compare', 'diff_q', 'buchou_team', 'buchou_tease', 'buchou_wall'],
      'g-renyoukei-meishi': ['buchou_gift', 'buchou_wall', 'buchou_home', 'close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('slip: calling the watch a bother gets a note, then only the two apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
