// Scripted playthrough of the real day185-yamaguchi quest (content/quests/day185/yamaguchi.yaml).
// Day 185, 夜 at グリーンハイツ's entrance (Wed 2 June; all profiles): 山口さん and an unclaimed navy umbrella in the
// 傘立て (not the player's, not hers, not 佐藤さん's; she tapes a note on it), then the library's 夏の読書リスト and her
// three picks. Asking her to borrow a book on her card is the slip. Target g-no-mono (g-dore, g-ichi as review) on
// all-profile nodes with no variants. No typed answers, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day185/yamaguchi.yaml', 'utf8')
const TARGETS = ['g-no-mono', 'g-dore']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 185,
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

const play = (q: CompiledQuest, a: 0 | 1, book: 0 | 1 | 2, borrow: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yama_hi', 'look'])
  r.choose(a)
  walk(r, ['yama_mine'])
  r.choose(a)
  walk(r, ['yama_note', 'note', 'yama_flyer', 'flyer', 'yama_chose', 'yama_list'])
  r.choose(book)
  walk(r, ['yama_book'])
  expect(nodeOf(r)).toBe('c_borrow')
  if (borrow === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_borrow_again')
    r.choose(a)
  } else r.choose(borrow)
  walk(r, ['yama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day185-yamaguchi playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 2, 'slip'],
    [1, 0, 'slip'],
  ] as const)('choices %s, book %s, borrow %s: targets taught, no flags', (a, book, borrow) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, book, borrow)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-no-mono': ['yama_hi', 'yama_mine', 'yama_note'],
      'g-dore': ['yama_list', 'yama_book'],
      'g-ichi': ['close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: asking her to borrow on her card gets a note, then only the two ways of going herself', () => {
    const opts = choiceOf(fm, 'c_borrow').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_borrow_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
