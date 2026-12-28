// Scripted playthrough of the real day244-souvenirs quest (content/quests/day244/souvenirs.yaml) with QuestRunner. Day
// 244, 昼 at the デパート's 地元の名店 corner (Sat 31 July; all profiles): お盆 souvenirs. おばあちゃん's promised sweet
// (flag obon_sweet), 金魚飴 for 陽太くん and さくらちゃん (one bag only is the slip), two boxes of 焼き菓子 (typed: 二つ;
// one → box_one → back). Target g-ku-suru on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day244/souvenirs.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 244,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, sweet: 0 | 1, slip: boolean, one: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_list', 'n_promise', 'staff_hi'])
  expect(nodeOf(r)).toBe('c_ask')
  r.choose(a)
  walk(r, ['staff_keep', 'staff_two'])
  expect(nodeOf(r)).toBe('c_sweet')
  r.choose(sweet)
  walk(r, [sweet === 0 ? 'sweet_mizu' : 'sweet_kuri', 'n_kids'])
  expect(nodeOf(r)).toBe('c_kids')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('kids_slip')
  }
  r.choose(a)
  walk(r, ['kids_ok', 'staff_family', 'n_think', 'n_kenta'])
  expect(nodeOf(r)).toBe('q_boxes')
  if (one) {
    expect(r.submit('一つください')).toEqual({ correct: true })
    walk(r, ['box_one'])
    expect(nodeOf(r)).toBe('q_boxes')
  }
  expect(r.submit('三つ')).toEqual({ correct: false })
  expect(r.submit('二つお願いします')).toEqual({ correct: true })
  walk(r, ['staff_bag'])
  expect(nodeOf(r)).toBe('c_bag')
  r.choose(a)
  walk(r, ['staff_total', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day244-souvenirs playthrough', () => {
  it.each([
    [0, 0, false, false],
    [1, 1, false, true],
    [0, 1, true, false],
    [1, 0, true, true],
  ] as const)('choice %s, sweet %s, slip %s, one box first %s: target taught, obon_sweet set', (a, sweet, slip, one) => {
    for (const q of all) {
      const r = play(q, a, sweet, slip, one)
      expect(r.state.flags).toEqual({ obon_sweet: sweet === 0 ? 'mizuyokan' : 'kuri_yokan' })
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-ku-suru')
    }
  })

  it('g-ku-suru sits on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    for (const id of ['n_think', 'staff_bag'])
      for (const q of all) {
        expect(teachIds(q, id)).toContain('grammar:g-ku-suru')
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    expect(textOf(fm, 'n_think')).toContain('小さくしたい')
    expect(textOf(fm, 'staff_bag')).toContain('二重にいたしましょうか')
  })

  it('slip: one bag only gets a note, then only the two-bag options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_kids').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('一袋だけ')
    expect(choiceOf(fm, 'kids_slip').options.map((o) => o.next)).toEqual(['kids_ok', 'kids_ok'])
  })

  it('the total matches the prices shown', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'c_sweet')).toContain('千八百円')
    expect(textOf(fm, 'n_kids')).toContain('三百八十円')
    expect(textOf(fm, 'n_think')).toContain('二千百六十円')
    expect(textOf(fm, 'staff_total')).toContain('六千八百八十円') // 1,800 + 2 × 2,160 + 2 × 380
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day244.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day244.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day244-souvenirs', location: 'station', away: 'depato', time: '昼' })
  })
})
