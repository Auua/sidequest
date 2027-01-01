// Scripted playthrough of the real day256-quiet-office quest (content/quests/day256/quiet-office.yaml) with QuestRunner.
// Day 256, 昼 at the office (Thu 12 Aug; all profiles): a quiet office with 部長 and 鈴木さん; ice before it melts;
// 部長's お盆 (his wife's sister's family); calling his wife 家内さん is the slip; typed 九時十二分; home before dark.
// Targets g-nai-uchi-ni, g-wa-mochiron on all-profile nodes. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day256/quiet-office.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 256,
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
const TARGETS = ['g-nai-uchi-ni', 'g-wa-mochiron']

const play = (q: CompiledQuest, quiet: 0 | 1, wife: 0 | 1 | 'slip', again: 0 | 1, typed: string, minute: boolean, early: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_quiet', 'bucho_ice', 'suzuki_ice', 'bucho_quiet'])
  expect(nodeOf(r)).toBe('c_quiet')
  r.choose(quiet)
  walk(r, ['bucho_obon'])
  expect(nodeOf(r)).toBe('c_wife')
  if (wife === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bucho_slip'])
    expect(nodeOf(r)).toBe('c_wife_again')
    r.choose(again)
  } else r.choose(wife)
  walk(r, ['bucho_family', 'bucho_promise', 'suzuki_laugh', 'bucho_train'])
  expect(nodeOf(r)).toBe('i_train')
  expect(r.submit('十二時二十二分です')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (minute) walk(r, ['bucho_minute'])
  walk(r, ['bucho_early'])
  expect(nodeOf(r)).toBe('c_early')
  r.choose(early)
  walk(r, ['n_work', 'n_check', 'bucho_bye', 'suzuki_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day256-quiet-office playthrough', () => {
  it.each([
    [0, 0, 0, '九時十二分です', false, 0],
    [1, 1, 0, '九時ごろです', true, 1],
    [0, 'slip', 0, '九時十二分発の新幹線です', false, 1],
    [1, 'slip', 1, '九時過ぎです', true, 0],
  ] as const)('quiet %s, wife %s / %s, typed %s: both targets taught, no flags', (quiet, wife, again, typed, minute, early) => {
    for (const q of all) {
      const r = play(q, quiet, wife, again, typed, minute, early)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-nai-uchi-ni': ['bucho_ice', 'bucho_early'],
      'g-wa-mochiron': ['bucho_family', 'n_check'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('who is in: 部長 and 鈴木さん speak; 高橋さん and 藤井さん are away and never speak', () => {
    const q = all[0]!
    const speakers = new Set(Object.values(q.nodes).map((n) => ('speaker' in n ? n.speaker : undefined)).filter(Boolean))
    expect(speakers.has('yamamoto')).toBe(true)
    expect(speakers.has('suzuki')).toBe(true)
    expect(speakers.has('takahashi')).toBe(false)
    expect(speakers.has('fujii')).toBe(false)
  })

  it('slip: 家内さん gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_wife').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_wife_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
