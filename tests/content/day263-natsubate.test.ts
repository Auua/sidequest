// Scripted playthrough of the real day263-natsubate quest (content/quests/day263/natsubate.yaml) with QuestRunner.
// Day 263, 昼 in the 休憩室 (Thu 19 Aug; all profiles): 鈴木さん's 夏バテ (そうめんばかり; 寝てばかり); 中村さん's advice
// (暑い暑いって言ってもしょうがない) and her 生姜焼き; 松田さん's reply: yes, fix the two-line deadline; 藤井さん
// (今さら言ってもしょうがない); fixing it today is the slip. Targets g-te-bakari-iru, g-temo-shouganai. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day263/natsubate.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 263,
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
const TARGETS = ['g-te-bakari-iru', 'g-temo-shouganai']

const play = (q: CompiledQuest, worry: 0 | 1, tip: 0 | 1, fix: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_lunch', 'nakamura_again', 'suzuki_confess', 'n_face'])
  expect(nodeOf(r)).toBe('c_worry')
  r.choose(worry)
  walk(r, ['suzuki_tired', 'nakamura_advice', 'suzuki_hot', 'nakamura_shouganai', 'nakamura_share'])
  expect(nodeOf(r)).toBe('c_tip')
  r.choose(tip)
  walk(r, ['takahashi_in', 'n_mail', 'fujii_regret', 'takahashi_found'])
  expect(nodeOf(r)).toBe('c_fix')
  if (fix === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_fix_again')
    r.choose(again)
  } else r.choose(fix)
  walk(r, ['takahashi_plan', 'fujii_next', 'suzuki_bento', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day263-natsubate playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 0],
    [0, 1, 'slip', 0],
    [1, 0, 'slip', 1],
  ] as const)('worry %s, tip %s, fix %s / %s: both targets taught, no flags', (worry, tip, fix, again) => {
    for (const q of all) {
      const r = play(q, worry, tip, fix, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-te-bakari-iru': ['suzuki_confess', 'nakamura_advice'],
      'g-temo-shouganai': ['nakamura_shouganai', 'fujii_regret'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it("松田さん's answer is yes, fix it; the fix is 藤井さん's next week, not today", () => {
    expect(SRC).toContain('ぜひ修正をお願いいたします')
    expect(SRC).toContain('直すのは来週、藤井さん')
  })

  it('slip: fixing it today gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_fix').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_fix_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
