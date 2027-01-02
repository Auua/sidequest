// Scripted playthrough of the real day211-yamaguchi quest (content/quests/day211/yamaguchi.yaml) with QuestRunner.
// Day 211, 夜 at the postboxes (Mon 28 June; all profiles): 山口さん asks the player to read a 絵本 at the library's
// 「読み聞かせの会」 on Saturday (the volunteer is unwell). Answering for 藤井さん is the slip. She lends
// 『ねこのポストやさん』; come at 九時半 to the 子ども室. Target g-tara-ii-desuka (and g-kikan-ni-kaisuu) on all-profile
// nodes with no variants. No flags; yamaguchi +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day211/yamaguchi.yaml', 'utf8')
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

const play = (q: CompiledQuest, answer: 0 | 1 | 'slip', again: 0 | 1, a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'y_hello', 'y_course', 'y_ill', 'y_ask'])
  expect(nodeOf(r)).toBe('c_answer')
  if (answer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_fujii'])
    expect(nodeOf(r)).toBe('c_answer_again')
    r.choose(again)
  } else r.choose(answer)
  walk(r, ['y_thanks', 'n_wonder'])
  r.choose(a)
  walk(r, ['y_book', 'y_story'])
  r.choose(a)
  walk(r, ['y_time', 'y_practice'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day211-yamaguchi playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('answer %s / %s / asks %s: targets taught, yamaguchi +1, no flags', (answer, again, a) => {
    for (const q of all) {
      const r = play(q, answer, again, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-tara-ii-desuka')
      expect(r.state.taughtToday).toContain('grammar:g-kikan-ni-kaisuu')
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    for (const id of ['n_wonder', 'y_book', 'y_time', 'y_practice'])
      for (const q of all) expect(teachIds(q, id), id).toContain('grammar:g-tara-ii-desuka')
    for (const q of all) expect(teachIds(q, 'y_course')).toContain('grammar:g-kikan-ni-kaisuu')
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('slip: answering for 藤井さん gets a note, then only the two accepting options', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_answer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_answer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
