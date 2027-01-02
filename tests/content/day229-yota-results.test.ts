// Scripted playthrough of the real day229-yota-results quest (content/quests/day229/yota-results.yaml). Day 229, 夜 at
// home (Fri 16 July; all profiles): 陽太くん's 期末テスト results by video call — 英語 九十二点, 数学 七十四点 (sixteen up;
// he watched the clock). Asking the class average is the slip. He asks whether the player comes at お盆 (the 13th).
// Repeats g-naa on all-profile nodes. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day229/yota-results.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 229,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, avg: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yota_hi', 'kenta_wow', 'yota_math'])
  r.choose(a)
  walk(r, ['yota_clock'])
  expect(nodeOf(r)).toBe('c_avg')
  if (avg === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_avg_again')
    r.choose(a)
  } else r.choose(avg)
  walk(r, ['kenta_proud', 'yota_summer', 'yota_obon'])
  r.choose(a)
  walk(r, ['yota_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day229-yota-results playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, average %s: g-naa taught, no flags', (a, avg) => {
    for (const q of all) {
      const r = play(q, a, avg)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-naa')
    }
  })

  it('g-naa sits on nodes every profile sees, with the same text everywhere', () => {
    const [fm] = all as [CompiledQuest]
    for (const id of ['kenta_wow', 'yota_summer', 'close'])
      for (const q of all) {
        expect(teachIds(q, id)).toContain('grammar:g-naa')
        expect(textOf(q, id)).toBe(textOf(fm, id))
        expect(textOf(q, id)).toMatch(/なあ/)
      }
  })

  it('the marks: 英語 九十二点 (from 八十八), 数学 七十四点 (from 五十八); お盆 on the 13th', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'yota_hi')).toContain('九十二点')
    expect(textOf(fm, 'yota_hi')).toContain('八十八点')
    expect(textOf(fm, 'yota_math')).toContain('七十四点')
    expect(textOf(fm, 'yota_math')).toContain('五十八点')
    expect(textOf(fm, 'c_obon')).toContain('十三日')
  })

  it('陽太くん says ちゃん to female players and くん to male players', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const q of [fm, ff]) for (const id of ['yota_hi', 'yota_obon']) expect(textOf(q, id)).toContain('{player}ちゃん')
    for (const q of [mf, mm]) for (const id of ['yota_hi', 'yota_obon']) expect(textOf(q, id)).toContain('{player}くん')
  })

  it('slip: asking the class average gets a note, then two praise answers', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_avg').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('平均')
    const again = choiceOf(fm, 'c_avg_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day229.yaml slot after holidays', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day229.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day229-yota-results', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
