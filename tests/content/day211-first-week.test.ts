// Scripted playthrough of the real day211-first-week quest (content/quests/day211/first-week.yaml) with QuestRunner.
// Day 211, 昼 at the office (Mon 28 June; all profiles): 松田さん's mail with the first three days' numbers on the new
// screen; 井上さん's words passed on. Replying at the end of the week is the slip. Targets g-to-itte-imashita and
// g-kikan-ni-kaisuu (and g-tara-ii-desuka) on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day211/first-week.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 211,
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

const play = (q: CompiledQuest, when: 0 | 1 | 'slip', again: 0 | 1, close: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail_head', 'mail_body', 'fujii_see', 'fujii_ask'])
  expect(nodeOf(r)).toBe('c_when')
  if (when === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_later'])
    expect(nodeOf(r)).toBe('c_when_again')
    r.choose(again)
  } else r.choose(when)
  walk(r, ['n_buchou', 'buchou_reply', 'takahashi_count'])
  expect(nodeOf(r)).toBe('c_close')
  r.choose(close)
  walk(r, ['reply', 'sent', 'fujii_note', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day211-first-week playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 0],
    ['slip', 1, 1],
  ] as const)('reply %s / %s / close %s: the targets are taught, no flags', (when, again, close) => {
    for (const q of all) {
      const r = play(q, when, again, close)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-to-itte-imashita', 'g-kikan-ni-kaisuu', 'g-tara-ii-desuka'])
        expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-to-itte-imashita': ['mail_body', 'buchou_reply', 'reply'],
      'g-kikan-ni-kaisuu': ['mail_body', 'fujii_see', 'takahashi_count'],
      'g-tara-ii-desuka': ['fujii_ask'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('slip: replying on Friday gets a note, then only the two same-day options', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_when').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_when_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
