// Scripted playthrough of the real day173-miwa quest (content/quests/day173/miwa.yaml) with QuestRunner.
// Day 173, 夜 at home (Fri 21 May; profiles f-f, m-f, m-m): 美和さん, nervous before her first cooking lesson with her
// mother on Sunday (肉じゃが), plans to measure every 「このくらい」 into a new notebook. Suggesting an online recipe is
// the slip. No target of its own (ruling 9); g-mon-dakara repeats on m_clumsy. No flags, no typed answers.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day173/miwa.yaml', 'utf8')
let all: CompiledQuest[] = []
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
  all = await Promise.all((['f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['bell', 'm_hi', 'm_sunday', 'm_clumsy', 'm_note'])
  expect(nodeOf(r)).toBe('react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['m_glad', 'm_ask'])
  expect(nodeOf(r)).toBe('nikujaga')
  r.choose(a)
  walk(r, ['m_beef', 'm_wait', 'm_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day173-miwa playthrough', () => {
  it('is for the three non-f-m profiles and has no partner lines', () => {
    expect(SRC).toContain('profiles: [f-f, m-f, m-m]')
    expect(SRC).not.toContain('speaker: partner')
    expect(SRC).not.toContain('variants:')
  })

  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('react %s, choices %s: もんだから taught, no flags', (react, a) => {
    for (const q of all) {
      const r = play(q, react, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-mon-dakara')
    }
  })

  it('Sunday is 肉じゃが with beef, her late father\'s favourite', () => {
    const text = (id: string) => {
      const n = all[0]?.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.raw
    }
    expect(text('m_sunday')).toContain('肉じゃが')
    expect(text('m_beef')).toContain('牛肉')
  })

  it('slip: the online-recipe reply gets a note, then only the two kind replies', () => {
    const opts = choiceOf(all[0]!, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
