// Scripted playthrough of the real day192-tests-pass quest (content/quests/day192/tests-pass.yaml) with QuestRunner.
// Day 192, 昼 at the office (Wed 9 June; all profiles): the three input-screen tests that failed on Monday; two pass,
// the phone-number test still fails (typed: 一つ目／電話番号); the cause is full-width hyphens in the test value; one
// line fixes the screen and all three pass. Blaming 藤井さん's test before looking is the slip. Target g-gimonshi-ka on four
// all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day192/tests-pass.yaml', 'utf8')
const TARGETS = ['g-gimonshi-ka']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 192,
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

const play = (q: CompiledQuest, why: 0 | 1 | 'slip', fix: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'result'])
  expect(nodeOf(r)).toBe('which_q')
  for (const wrong of ['二つ目', '三つ目', '名前です', '人数です', '全部']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_why'])
  expect(nodeOf(r)).toBe('c_why')
  if (why === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_why_again')
    r.choose(fix)
  } else r.choose(why)
  walk(r, ['look', 'takahashi_space', 'fujii_ime', 'n_half', 'takahashi_real'])
  r.choose(fix)
  walk(r, ['rerun', 'result2', 'fujii_finally', 'takahashi_memo', 'fujii_note', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day192-tests-pass playthrough', () => {
  it.each([
    [0, 0, '一つ目'],
    [1, 1, '電話番号のテストです'],
    ['slip', 0, '一つめ'],
    ['slip', 1, '電話番号です'],
  ] as const)('why %s, fix %s, typed %s: the target is taught, no flags', (why, fix, typed) => {
    for (const q of quests) {
      const r = play(q, why, fix, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the target sits on four all-profile nodes without variants', () => {
    for (const id of ['fujii_why', 'n_half', 'fujii_finally', 'takahashi_memo'])
      for (const q of quests) expect(teachIds(q, id), id).toContain('grammar:g-gimonshi-ka')
    const raw = SRC.split('\n')
    expect(raw.some((l) => l.includes('variants:'))).toBe(false)
  })

  it('slip: blaming her test gets a note, then only the two apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_why').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_why_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
