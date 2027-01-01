// Scripted playthrough of the real day253-out-of-office quest (content/quests/day253/out-of-office.yaml) with QuestRunner.
// Day 253, 昼 at the office (Mon 9 Aug; all profiles): the お盆 自動返信 for 13–16 Aug (back Tue 17), shown to 部長
// before it is set; 鈴木さん (also off Tue 17) must write 十八日. Promising to check mail over the holiday is the slip.
// Targets g-te-kara-de-nai-to, g-ba-yokatta on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day253/out-of-office.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 253,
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
const TARGETS = ['g-te-kara-de-nai-to', 'g-ba-yokatta']

const play = (q: CompiledQuest, end: 0 | 1, slip: boolean, reply: 0 | 1, answer: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'bucho_rule', 'suzuki_confess', 'bucho_why', 'n_screen', 'n_draft'])
  expect(nodeOf(r)).toBe('c_close')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_close_again')
  }
  r.choose(end)
  walk(r, [end === 0 ? 'doc_a' : 'doc_b', 'n_print', 'bucho_read', 'bucho_ok', 'suzuki_ask'])
  expect(nodeOf(r)).toBe('i_suzuki')
  expect(r.submit('十七日です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['suzuki_thanks', 'bucho_period', 'bucho_last_year'])
  expect(nodeOf(r)).toBe('c_reply')
  r.choose(reply)
  walk(r, ['n_set', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day253-out-of-office playthrough', () => {
  it.each([
    [0, false, 0, '十八日です'],
    [1, false, 1, '十八日以降です'],
    [0, true, 1, '水曜日です'],
    [1, true, 0, '十八日の水曜日です'],
  ] as const)('ending %s, slip %s, reply %s, typed %s: both targets taught, no flags', (end, slip, reply, answer) => {
    for (const q of all) {
      const r = play(q, end, slip, reply, answer)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-te-kara-de-nai-to': ['bucho_rule', 'n_print'],
      'g-ba-yokatta': ['suzuki_confess', 'bucho_last_year'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the mail is a written-style document with the canon dates (13–16 Aug, back on the 17th)', () => {
    const q = all[0]!
    for (const id of ['doc_a', 'doc_b']) {
      const n = q.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      expect(n.style).toBe('document')
    }
    const docs = SRC.split('\n').filter((l) => l.includes('【自動返信】'))
    expect(docs).toHaveLength(2)
    for (const d of docs) {
      expect(d).toContain('八月十三日（金）から十六日（月）まで')
      expect(d).toContain('十七日（火）以降')
      expect(d).not.toContain('実家')
    }
  })

  it('slip: promising to check mail gets a note, then only the two ordinary endings', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_close').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_close_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
