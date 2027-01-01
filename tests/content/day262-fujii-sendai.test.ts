// Scripted playthrough of the real day262-fujii-sendai quest (content/quests/day262/fujii-sendai.yaml) with QuestRunner.
// Day 262, 夕方 at the office (Wed 18 Aug; all profiles): 藤井さん's third past paper in 仙台, 六十六点 (pass mark 七十点);
// her 伯母's お守り and the LINE thanks (いただきまして); a sticker alone is the slip; 鈴木さん's advice; 部長 leaves
// (もうお帰りですか; 奥様がお待ちです). Targets g-o-desu, g-mashite on all-profile nodes. fujii +1, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day262/fujii-sendai.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 262,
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
const TARGETS = ['g-o-desu', 'g-mashite']

const play = (q: CompiledQuest, score: 0 | 1, draft: 0 | 1 | 'slip', again: 0 | 1, advice: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_hi', 'n_sheet', 'fujii_four'])
  expect(nodeOf(r)).toBe('c_score')
  r.choose(score)
  walk(r, ['fujii_morning', 'fujii_omamori', 'fujii_draft', 'fujii_stiff'])
  expect(nodeOf(r)).toBe('c_draft')
  if (draft === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_draft_again')
    r.choose(again)
  } else r.choose(draft)
  walk(r, ['fujii_send', 'suzuki_come', 'suzuki_advice'])
  expect(nodeOf(r)).toBe('c_advice')
  r.choose(advice)
  walk(r, ['n_bag', 'fujii_bucho', 'bucho_ask', 'fujii_report', 'bucho_warm', 'n_phone', 'suzuki_phone', 'bucho_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day262-fujii-sendai playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [0, 'slip', 0, 1],
    [1, 'slip', 1, 0],
  ] as const)('score %s, draft %s / %s, advice %s: both targets taught, fujii +1, no flags', (score, draft, again, advice) => {
    for (const q of all) {
      const r = play(q, score, draft, again, advice)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-mashite': ['fujii_draft'],
      'g-o-desu': ['fujii_bucho', 'suzuki_phone'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the score is 六十六点, four short of 七十点 (Review Focus 3)', () => {
    expect(SRC).toContain('赤いペンで「六十六点」と書いてある')
    expect(SRC).toContain('合格は七十点なので、まだ四点足りない')
    expect(SRC).not.toMatch(/七十[一-九]点|六十[七-九]点/)
  })

  it('slip: a sticker alone gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_draft').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_draft_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
