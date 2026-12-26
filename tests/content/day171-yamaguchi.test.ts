// Scripted playthrough of the real day171-yamaguchi quest (content/quests/day171/yamaguchi.yaml) with QuestRunner.
// Day 171, 夜 at グリーンハイツ's entrance (Wed 19 May; all profiles): 山口さん and the library's rainy-day loan
// umbrellas (unclaimed station umbrellas), the 「梅雨の本」 corner and 『五月雨の町』, the 風鈴 heard from below. The slip:
// "a lost umbrella needn't be returned". Day 171's targets repeated on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day171/yamaguchi.yaml', 'utf8')
const TARGETS = ['g-kawari-ni', 'g-atta', 'g-to-yomimasu']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 171,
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

const play = (q: CompiledQuest, a: 0 | 1, ret: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yama_hi'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(a)
  walk(r, ['yama_rain', 'umbrella_look', 'yama_kasa', 'yama_origin'])
  expect(nodeOf(r)).toBe('c_mine')
  r.choose(a)
  walk(r, ['yama_mine'])
  expect(nodeOf(r)).toBe('c_return')
  if (ret === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_return_again')
    r.choose(a)
  } else r.choose(ret)
  walk(r, ['yama_kids', 'yama_bag', 'flyer', 'yama_book'])
  expect(nodeOf(r)).toBe('c_guess')
  r.choose(a)
  walk(r, ['yama_read'])
  expect(nodeOf(r)).toBe('c_book')
  r.choose(a)
  walk(r, ['yama_furin'])
  expect(nodeOf(r)).toBe('c_furin')
  r.choose(a)
  walk(r, ['yama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day171-yamaguchi playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, return %s: all three targets taught, no flags', (a, ret) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, ret)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants and no profile limit', () => {
    const where: Record<string, string> = { 'g-kawari-ni': 'yama_kids', 'g-atta': 'yama_bag', 'g-to-yomimasu': 'yama_read' }
    for (const [g, id] of Object.entries(where))
      for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
    expect(SRC).not.toMatch(/^profiles:/m)
  })

  it('slip: "no need to return it" gets a note, then only the two apologies', () => {
    const opts = choiceOf(fm, 'c_return').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_return_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
