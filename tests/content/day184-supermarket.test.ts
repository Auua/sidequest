// Scripted playthrough of the real day184-supermarket quest (content/quests/day184/supermarket.yaml) with QuestRunner.
// Day 184, 夕方 at 駅前のスーパー (Tue 1 June; all profiles): the 梅仕事コーナー; 氷砂糖 for her own jar (one kilo, canon
// 181); which is for syrup (ロック); the yellow 完熟梅 are for 梅干し; pressing one is the slip; typed: 一キロ (二キロ →
// b_two). Target g-ga-new-info (repeats g-ni-mieru, g-totemo-amari) on all-profile nodes, every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day184/supermarket.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 184,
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

const play = (q: CompiledQuest, ask: 0 | 1, touch: 0 | 2 | 'slip', again: 0 | 1, answer: string, two: boolean, more: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'corner', 'n_need', 'n_empty'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(ask)
  walk(r, ['tenin_back', 'n_two', 'p_which', 'tenin_rock', 'tenin_ice', 'n_yellow', 'p_yellow', 'tenin_ripe'])
  expect(nodeOf(r)).toBe('c_touch')
  if (touch === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tenin_slip'])
    expect(nodeOf(r)).toBe('c_touch_again')
    r.choose(again)
  } else r.choose(touch)
  expect(nodeOf(r)).toBe('type_kilo')
  for (const no of ['はい', '三キロです', '四リットルです', '一袋です']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (two) walk(r, ['b_two'])
  walk(r, ['tenin_bag'])
  expect(nodeOf(r)).toBe('c_more')
  r.choose(more)
  walk(r, ['tenin_pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

const TARGETS = ['grammar:g-ga-new-info', 'grammar:g-ni-mieru', 'grammar:g-totemo-amari']

describe('day184-supermarket playthrough', () => {
  it.each([
    [0, 0, 0, '一キロです', false, 0],
    [1, 2, 0, '私の分は一キロです', false, 1],
    [0, 'slip', 0, '1キロです', false, 1],
    [1, 'slip', 1, '一キロ漬けます', false, 0],
    [0, 0, 0, '二キロです', true, 0],
  ] as const)('ask %s, touch %s/%s, typed %s: the targets taught on every profile, no flags', (ask, touch, again, answer, two, more) => {
    for (const q of all) {
      const r = play(q, ask, touch, again, answer, two, more)
      expect(r.state.flags).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the targets sit on nodes every profile sees, and the quest has no variants or profiles', () => {
    for (const q of all) {
      for (const id of ['p_which', 'tenin_rock', 'tenin_ripe']) expect(teachIds(q, id), id).toContain('grammar:g-ga-new-info')
      for (const id of ['tenin_ice', 'p_yellow']) expect(teachIds(q, id), id).toContain('grammar:g-ni-mieru')
      expect(teachIds(q, 'tenin_rock')).toContain('grammar:g-totemo-amari')
    }
    expect(SRC).not.toContain('variants:')
    expect(SRC).not.toContain('profiles:')
  })

  it('slip: pressing the ripe 梅 gets a note, then only the two remaining remarks', () => {
    const opts = choiceOf(all[0]!, 'c_touch').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(all[0]!, 'c_touch_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('one kilo of 氷砂糖 for one kilo of 梅, ¥450 (canon 181)', () => {
    const raw = (id: string) => {
      const n = all[0]?.nodes[id]
      return n && 'text' in n && n.text ? n.text.raw : ''
    }
    expect(raw('corner')).toContain('氷砂糖（ロック）一キロ　四百五十円')
    expect(raw('tenin_bag')).toContain('一袋')
    expect(raw('close')).toContain('四百五十円')
    expect(raw('close')).toContain('土曜日　十時')
  })
})
