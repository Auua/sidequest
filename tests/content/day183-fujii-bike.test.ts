// Scripted playthrough of the real day183-fujii-bike quest (content/quests/day183/fujii-bike.yaml) with QuestRunner.
// Day 183, 夕方 (Mon 31 May; all profiles): 藤井さん's chain off at the 駐輪場 in the rain; the player fixes it with the
// 管理人's advice; 藤井さん's plain-speech slips (タメ口); the player asks for a rag (typed; washing → b_wash); leaving it
// without a word is the slip; after dinner the 除湿機 comes back. Target g-futsuukei (and g-ukemi-mochinushi) on every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day183/fujii-bike.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 183,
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

const play = (q: CompiledQuest, call: 0 | 1, help: 0 | 1, tame: 0 | 1, answer: string, wash: boolean, ret: 0 | 2 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_oops'])
  expect(nodeOf(r)).toBe('c_call')
  r.choose(call)
  walk(r, ['fujii_skirt', 'n_skirt'])
  expect(nodeOf(r)).toBe('c_help')
  r.choose(help)
  walk(r, ['kanri_tip', 'kanri_how', 'n_fix', 'fujii_caught', 'fujii_tame'])
  expect(nodeOf(r)).toBe('c_tame')
  r.choose(tame)
  walk(r, ['fujii_try'])
  expect(nodeOf(r)).toBe('type_rag')
  for (const no of ['はい', '大丈夫です', 'ありがとうございます', '雑巾']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (wash) walk(r, ['b_wash'])
  walk(r, ['kanri_rag', 'n_wipe'])
  expect(nodeOf(r)).toBe('c_return')
  if (ret === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['kanri_slip'])
    expect(nodeOf(r)).toBe('c_return_again')
    r.choose(again)
  } else r.choose(ret)
  walk(r, ['kanri_bye', 'n_walk', 'fujii_later', 'n_night', 'fujii_back', 'fujii_own', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day183-fujii-bike playthrough', () => {
  it.each([
    [0, 0, 0, '雑巾を貸していただけませんか', false, 0, 0],
    [1, 1, 1, '何か拭くものはありますか', false, 2, 0],
    [0, 1, 0, 'タオルを貸してください', false, 'slip', 0],
    [1, 0, 1, '手を洗える所はありますか', true, 'slip', 1],
    [0, 0, 1, 'トイレはどこですか', true, 0, 0],
  ] as const)('call %s, help %s, tame %s, typed %s: g-futsuukei taught on every profile, no flags', (call, help, tame, answer, wash, ret, again) => {
    for (const q of all) {
      const r = play(q, call, help, tame, answer, wash, ret, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-futsuukei')
      expect(r.state.taughtToday).toContain('grammar:g-ukemi-mochinushi')
    }
  })

  it('the target sits on nodes every profile sees, and the quest has no variants or profiles', () => {
    for (const q of all) {
      for (const id of ['fujii_oops', 'fujii_caught', 'fujii_tame', 'fujii_try']) expect(teachIds(q, id), id).toContain('grammar:g-futsuukei')
      expect(teachIds(q, 'fujii_skirt')).toContain('grammar:g-ukemi-mochinushi')
    }
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: leaving the rag without a word gets a note, then only the two thankful replies', () => {
    const opts = choiceOf(all[0]!, 'c_return').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_return_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the 除湿機 comes back tonight with the tank washed, and her own arrives on Saturday', () => {
    const raw = (id: string) => {
      const n = all[0]?.nodes[id]
      return n && 'text' in n && n.text ? n.text.raw : ''
    }
    expect(raw('fujii_back')).toContain('タンクも、洗っておきました')
    expect(raw('fujii_own')).toContain('同じの')
    expect(raw('fujii_own')).toContain('土曜日')
  })
})
