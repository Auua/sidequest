// Scripted playthrough of the real day239-proposal-review quest (content/quests/day239/proposal-review.yaml) with
// QuestRunner. Day 239, 昼 (Mon 26 July; all profiles; office): 部長 reads the 提案書（案）, 高橋さん brings the schedule
// (九月 設計, 十月〜十一月 開発, 十二月 公開) and 部長 sets the costs (開発費 二百八十万円, 保守 月三万円, 税別). Writing a
// firm go-live date is the slip. Targets g-wa-dou-deshou-ka, g-ba-ii-desuka on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day239/proposal-review.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 239,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-wa-dou-deshou-ka', 'grammar:g-ba-ii-desuka']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, hanabi: 0 | 1, sched: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_hanabi'])
  expect(nodeOf(r)).toBe('c_hanabi')
  r.choose(hanabi)
  walk(r, ['buchou_good', 'n_read', 'buchou_one', 'n_ask_kaki', 'buchou_kaki', 'takahashi_in', 'schedule', 'takahashi_dec'])
  expect(nodeOf(r)).toBe('c_sched')
  if (sched === 'slip0' || sched === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['buchou_slip'])
    expect(nodeOf(r)).toBe('c_sched_again')
    r.choose(sched === 'slip0' ? 0 : 1)
  } else r.choose(sched)
  walk(r, ['buchou_sched', 'n_hiyou', 'buchou_cost', 'cost', 'n_zeibetsu', 'buchou_zei', 'takahashi_out', 'buchou_next', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day239-proposal-review playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip0'],
    [1, 'slip1'],
  ] as const)('hanabi %s, schedule %s: all targets taught; no flags', (hanabi, sched) => {
    for (const q of quests) {
      const r = play(q, hanabi, sched)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: a firm date; c_sched_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_sched').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('十二月一日')
    const again = choiceOf(q, 'c_sched_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_hanabi').options) expect(o.etiquette).toBeUndefined()
  })

  it('the schedule and the costs are the ruling numbers', () => {
    const q = quests[0]!
    const sched = textOf(q, 'schedule')
    for (const s of ['九月　設計', '十月〜十一月　開発', '十二月　公開']) expect(sched).toContain(s)
    const cost = textOf(q, 'cost')
    expect(cost).toContain('開発費　二百八十万円（税別）')
    expect(cost).toContain('保守　月三万円（税別）')
    expect(textOf(q, 'buchou_cost')).toContain('二百八十万円')
    expect(textOf(q, 'buchou_cost')).toContain('月三万円')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-wa-dou-deshou-ka': ['n_ask_kaki', 'takahashi_dec'],
      'g-ba-ii-desuka': ['n_hiyou', 'n_zeibetsu'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day239.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day239.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day239-proposal-review', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
