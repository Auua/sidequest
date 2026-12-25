// Scripted playthrough of the real day164-bug quest (content/quests/day164/bug.yaml) with QuestRunner. Day 164, 昼
// at the office (Wed 12 May; all profiles): 藤井さん's morning test of a same-day cancellation gets 二時間 instead of
// 三十分 (typed); 高橋さん traces it to the server clock on 世界標準時, nine hours behind (typed: 九時); blaming the server
// setting is the slip. Targets g-sei-de and g-ta-bakari on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day164/bug.yaml', 'utf8')
const TARGETS = ['g-sei-de', 'g-ta-bakari']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 164,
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

const play = (q: CompiledQuest, a: 0 | 1, fix: 0 | 1 | 'slip', wait = '三十分のはずです', gap = '九時までです') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_found', 'f_explain', 'record', 'f_ask'])
  expect(nodeOf(r)).toBe('wait_q')
  expect(r.submit('二時間')).toEqual({ correct: false })
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(wait)).toEqual({ correct: true })
  walk(r, ['f_yes', 'think'])
  expect(nodeOf(r)).toBe('c_look')
  r.choose(a)
  walk(r, ['log', 'odd', 'takahashi', 'takahashi_diff'])
  expect(nodeOf(r)).toBe('gap_q')
  expect(r.submit('八時まで')).toEqual({ correct: false })
  expect(r.submit('九時間')).toEqual({ correct: false })
  expect(r.submit(gap)).toEqual({ correct: true })
  walk(r, ['takahashi_yes', 'fujii_aha'])
  expect(nodeOf(r)).toBe('c_fix')
  if (fix === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_fix_again')
    r.choose(a)
  } else r.choose(fix)
  walk(r, ['takahashi_tip', 'fix', 'fujii_test', 'takahashi_good'])
  expect(nodeOf(r)).toBe('c_thanks')
  r.choose(a)
  walk(r, ['fujii_slides', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day164-bug playthrough', () => {
  it.each([
    [0, 0, '三十分のはずです', '九時までです'],
    [1, 1, '当日だから、三十分', '朝の九時まで'],
    [0, 'slip', '30分', '9時前まで'],
    [1, 'slip', '二時間じゃなくて、三十分', '八時五十九分まで'],
  ] as const)('choices %s, fix %s, typed %s / %s: both targets taught, no flags', (a, fix, wait, gap) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, fix, wait, gap)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-sei-de': ['takahashi_yes', 'fujii_aha'],
      'g-ta-bakari': ['f_explain'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: blaming the server setting gets a note, then only the two own-code fixes', () => {
    const opts = choiceOf(fm, 'c_fix').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_fix_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
