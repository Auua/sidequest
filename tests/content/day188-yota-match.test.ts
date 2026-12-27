// Scripted playthrough of the real day188-yota-match quest (content/quests/day188/yota-match.yaml) with QuestRunner.
// Day 188, 夜 at home (Sat 5 June; all profiles; presentation phone): the family LINE; 母 posts 父's video of
// 陽太くん's first goal (a ball stuck in a puddle; lost 一対二), then the 焼き肉 photo. Opening with the loss is the
// slip. Day 188's g-ga-s2 repeated on 父's polite lines (no variants). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day188/yota-match.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 188,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, react: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_video', 'video', 'chichi_rain', 'mama_score'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['chichi_shake', 'mama_obaachan', 'photo', 'mama_yota'])
  r.choose(a)
  walk(r, ['mama_reply', 'chichi_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day188-yota-match playthrough', () => {
  it('is a phone (LINE) quest', () => {
    expect(fm.presentation).toBe('phone')
  })

  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, reaction %s: g-ga-s2 taught, no flags', (a, react) => {
    for (const q of [fm, mm]) {
      const r = play(q, a, react)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-ga-s2')
    }
  })

  it("g-ga-s2 sits on 父's lines for every profile, with no variants", () => {
    for (const id of ['chichi_rain', 'chichi_bye']) {
      for (const q of [fm, mm]) expect(teachIds(q, id)).toContain('grammar:g-ga-s2')
      expect(textOf(fm, id)).toBe(textOf(mm, id))
    }
  })

  it('slip: opening with the loss gets a note, then only the two congratulations', () => {
    const opts = choiceOf(fm, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
