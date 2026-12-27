// Scripted playthrough of the real day199-fujii-blamed quest (content/quests/day199/fujii-blamed.yaml) with QuestRunner.
// Day 199, 昼 at the office (Wed 16 June; all profiles): 井上さん tries the input screen by video call; afterwards one
// test fails and 鈴木さん blames 藤井さん's change; the cause is the player's own Monday change to the shared test data
// (typed: 私です). Two slips: joining the blame, and fixing it without apologising. Targets g-ukemi-direct,
// g-wake-ga-nai and g-a-so-bunmyaku on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day199/fujii-blamed.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-ukemi-direct': ['t_praised', 'n_doubt', 'close'],
  'g-wake-ga-nai': ['fujii_soft', 't_data'],
  'g-a-so-bunmyaku': ['n_that_time', 't_sono', 'suzuki_sorry'],
}
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 199,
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
const slipThen = (r: QuestRunner, slipNode: string, again: string, pick: number) => {
  expect(r.view().kind).toBe('feedback')
  r.advance()
  walk(r, [slipNode])
  expect(nodeOf(r)).toBe(again)
  r.choose(pick)
}

type Pick = 0 | 1 | 'slip'
const play = (q: CompiledQuest, answer: 0 | 1, react: Pick, own: Pick, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'inoue_likes', 'inoue_ask'])
  expect(nodeOf(r)).toBe('c_answer')
  r.choose(answer)
  walk(r, ['inoue_ok', 't_praised', 'fujii_push', 'result', 'suzuki_blame', 'n_doubt', 'fujii_soft'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    slipThen(r, 'slip_react', 'c_react_again', 0)
  } else r.choose(react)
  walk(r, ['t_data', 'history'])
  expect(nodeOf(r)).toBe('who_q')
  for (const wrong of ['藤井さんです', '鈴木さんです', 'わかりません', 'はい', '月曜日です']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['n_that_time', 't_sono'])
  expect(nodeOf(r)).toBe('c_own')
  if (own === 'slip') {
    r.choose(2)
    slipThen(r, 'slip_own', 'c_own_again', 1)
  } else r.choose(own)
  walk(r, ['fujii_ok', 'suzuki_sorry', 't_settle', 'fix', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day199-fujii-blamed playthrough', () => {
  it.each([
    [0, 0, 0, '私です'],
    [1, 1, 1, '私が変えました'],
    [0, 'slip', 0, 'わたしです'],
    [1, 0, 'slip', 'すみません、私の変更でした'],
    [0, 'slip', 'slip', '変えたのは私です'],
  ] as const)('answer %s, react %s, own %s, typed %s: every target is taught, no flags', (answer, react, own, typed) => {
    for (const q of quests) {
      const r = play(q, answer, react, own, typed)
      expect(r.state.flags).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('each target sits on its all-profile nodes, and the quest has no variants', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${g} on ${id}`).toContain(`grammar:${g}`)
    expect(SRC.split('\n').some((l) => l.includes('variants:'))).toBe(false)
  })

  it('the two slips get a note, then only the two good options', () => {
    const q = quests[0]!
    for (const [c, again] of [['c_react', 'c_react_again'], ['c_own', 'c_own_again']] as const) {
      const opts = choiceOf(q, c).options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.etiquette).toBeDefined()
      const rest = choiceOf(q, again).options
      expect(rest).toHaveLength(2)
      for (const o of rest) expect(o.etiquette).toBeUndefined()
    }
  })
})
