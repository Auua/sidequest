// Scripted playthrough of the real day170-review-fujii quest (content/quests/day170/review-fujii.yaml) with
// QuestRunner. Day 170, 昼 at the office (Tue 18 May; all profiles): the player reviews 藤井さん's first feature, the
// demo-data helper (typed: 九十分 / 一時間半 for three same-day waits); one point: "today" from the server clock instead
// of the shared date function. Taking the fix over yourself is the slip. Targets g-tsumori-wa-nai, g-no-wa-kara-da and
// g-te-shouganai on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day170/review-fujii.yaml', 'utf8')
const TARGETS = ['g-tsumori-wa-nai', 'g-no-wa-kara-da', 'g-te-shouganai']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 170,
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

const play = (q: CompiledQuest, a: 0 | 1, tell: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_ask'])
  r.choose(a)
  walk(r, ['fujii_explain', 'code', 'fujii_q'])
  expect(nodeOf(r)).toBe('wait_q')
  expect(r.submit('三十分')).toEqual({ correct: false })
  expect(r.submit('二時間')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['fujii_why', 'nice'])
  r.choose(a)
  walk(r, ['spot', 'think2'])
  expect(nodeOf(r)).toBe('c_tell')
  if (tell === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_tell_again')
    r.choose(a)
  } else r.choose(tell)
  walk(r, ['fujii_sorry'])
  r.choose(a)
  walk(r, ['takahashi', 'fujii_nervous'])
  r.choose(a)
  walk(r, ['fujii_fix', 'fix', 'fujii_first', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day170-review-fujii playthrough', () => {
  it.each([
    [0, 0, '九十分'],
    [1, 1, '一時間半です'],
    [0, 'slip', '三十分が三人だから、九十分'],
    [1, 'slip', '90分'],
  ] as const)('choices %s, tell %s, typed %s: all targets taught, no flags', (a, tell, typed) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, tell, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-tsumori-wa-nai': ['fujii_sorry'],
      'g-no-wa-kara-da': ['takahashi'],
      'g-te-shouganai': ['fujii_nervous'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: taking the fix over gets a note, then only the two ways of handing it back', () => {
    const opts = choiceOf(fm, 'c_tell').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_tell_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
