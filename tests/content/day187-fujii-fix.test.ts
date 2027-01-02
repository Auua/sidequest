// Scripted playthrough of the real day187-fujii-fix quest (content/quests/day187/fujii-fix.yaml) with QuestRunner.
// Day 187, 夕方 at the office (Fri 4 June; all profiles): 藤井さん fixed her first bug alone (the 九時台 slots sorted as
// text came out at the bottom of the 予約一覧); typed: the top of the corrected list, 九時半. Asking why one line took
// all afternoon is the slip. Targets g-nakanaka-zehi, g-deshou-q, g-ja-nai-ka on all-profile nodes (the じゃない line
// has a male variant that teaches it too). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day187/fujii-fix.yaml', 'utf8')
const TARGETS = ['g-nakanaka-zehi', 'g-deshou-q', 'g-ja-nai-ka']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 187,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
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

const play = (q: CompiledQuest, a: 0 | 1, praise: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail', 'fujii_done'])
  r.choose(a)
  walk(r, ['fujii_cause', 'fujii_test'])
  expect(nodeOf(r)).toBe('order_q')
  expect(r.submit('十時')).toEqual({ correct: false })
  expect(r.submit('六時')).toEqual({ correct: false })
  expect(r.submit('九時')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_green'])
  expect(nodeOf(r)).toBe('c_praise')
  if (praise === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_praise_again')
    r.choose(a)
  } else r.choose(praise)
  walk(r, ['wow', 'suzuki', 'fujii_suzuki', 'takahashi_review', 'takahashi_release'])
  r.choose(a)
  walk(r, ['fujii_zehi', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day187-fujii-fix playthrough', () => {
  it.each([
    [0, 0, '九時半'],
    [1, 1, '九時半が一番上です'],
    [0, 'slip', '9時半'],
    [1, 'slip', '九時半の予約'],
  ] as const)('choices %s, praise %s, typed %s: all targets taught, no flags', (a, praise, typed) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, praise, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; only wow has a variant, and both forms teach じゃない', () => {
    const where: Record<string, string[]> = {
      'g-nakanaka-zehi': ['fujii_done', 'fujii_zehi'],
      'g-deshou-q': ['suzuki', 'takahashi_review'],
      'g-ja-nai-ka': ['wow'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    for (const id of ['fujii_done', 'fujii_zehi', 'suzuki', 'takahashi_review']) expect(textOf(fm, id)).toBe(textOf(mm, id))
    expect(textOf(fm, 'wow')).toContain('すごいじゃない！')
    expect(textOf(ff, 'wow')).toContain('すごいじゃない！')
    expect(textOf(mf, 'wow')).toContain('すごいじゃないか！')
    expect(textOf(mm, 'wow')).toContain('すごいじゃないか！')
  })

  it('slip: one line all afternoon gets a note, then only the two apologies', () => {
    const opts = choiceOf(fm, 'c_praise').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_praise_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
