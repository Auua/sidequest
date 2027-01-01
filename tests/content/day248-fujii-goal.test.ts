// Scripted playthrough of the real day248-fujii-goal quest (content/quests/day248/fujii-goal.yaml) with QuestRunner.
// Day 248, 昼 in the break room (Wed 4 Aug; all profiles): 藤井さん's first past paper, 六十点 (pass 七十点).
// Comparing her with 鈴木さん's 八十四点 is the slip. Targets g-ni-totte, g-to-shite on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day248/fujii-goal.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 248,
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
const TARGETS = ['g-ni-totte', 'g-to-shite']

const play = (q: CompiledQuest, score: 0 | 1 | 'slip', again: 0 | 1, ask: 0 | 1, advice: 0 | 1, sendai: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_paper', 'fujii_hi', 'fujii_score'])
  expect(nodeOf(r)).toBe('c_score')
  if (score === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_compare', 'n_slip'])
    expect(nodeOf(r)).toBe('c_score_again')
    r.choose(again)
  } else r.choose(score)
  walk(r, ['fujii_why', 'fujii_why2'])
  r.choose(ask)
  walk(r, ['fujii_weak', 'n_memory'])
  r.choose(advice)
  walk(r, [advice === 0 ? 'fujii_me' : 'fujii_redo', 'fujii_sendai'])
  r.choose(sendai)
  walk(r, [sendai === 0 ? 'fujii_rest' : 'fujii_train', 'fujii_close', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day248-fujii-goal playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 0, 1, 1, 1],
    ['slip', 0, 0, 1, 0],
    ['slip', 1, 1, 0, 1],
  ] as const)('score %s / %s, ask %s, advice %s, sendai %s: the targets are taught, no flags', (score, again, ask, advice, sendai) => {
    for (const q of all) {
      const r = play(q, score, again, ask, advice, sendai)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ni-totte': ['fujii_why', 'fujii_close'],
      'g-to-shite': ['fujii_why2', 'fujii_weak', 'n_memory'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the score facts: 六十点, pass 七十点, past papers to 仙台', () => {
    const q = all[0]!
    const text = (id: string) => {
      const n = q.nodes[id]
      return n && 'text' in n ? JSON.stringify(n.text) : ''
    }
    expect(text('fujii_score')).toContain('六十点')
    expect(text('fujii_score')).toContain('七十点')
    expect(text('fujii_sendai')).toContain('仙台')
  })

  it('slip: comparing with 鈴木さん gets a note, then only the two apologies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_score').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_score_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
