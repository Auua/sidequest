// Scripted playthrough of the real day243-tanaka-line quest (content/quests/day243/tanaka-line.yaml). Day 243, 夜 at
// home (Fri 30 July; profiles f-f, m-f, m-m; phone): 田中先輩 in 横浜 heard the 提案書 went out on Tuesday, three days
// early; the answer after お盆 (よね); the costs (よね) — writing the amounts in LINE is the slip; her template helped,
// but it was the player listening (おかげだよ); お盆 (よね) and her own in 横浜; the close: thanks to her template
// (おかげで). Repeats g-yo-ne and g-okage-de. tanaka +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day243/tanaka-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 243,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, cost: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hi'])
  r.choose(a)
  walk(r, ['t_answer', 't_cost'])
  expect(nodeOf(r)).toBe('c_cost')
  if (cost === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_cost_again')
    r.choose(a)
  } else r.choose(cost)
  walk(r, ['t_template'])
  r.choose(a)
  walk(r, ['t_okage', 't_obon'])
  r.choose(a)
  walk(r, ['t_obon2', 't_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day243-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, cost %s: tanaka +1, repeats taught, no flags', (a, cost) => {
    for (const q of quests) {
      const r = play(q, a, cost)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
      for (const g of ['g-yo-ne', 'g-okage-de']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('repeats sit on the same nodes in every profile', () => {
    const where: Record<string, string[]> = {
      'g-yo-ne': ['t_answer', 't_cost', 't_obon'],
      'g-okage-de': ['t_okage', 'close'],
    }
    const [ff] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(ff, id))
        }
    expect(textOf(ff, 't_okage')).toContain('聞いたおかげだよ')
    expect(textOf(ff, 'close')).toContain('ひな形のおかげで')
  })

  it('the proposal facts: sent Tuesday, three days early; the answer after お盆; no amounts from 田中先輩', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 't_hi')).toContain('火曜日')
    expect(textOf(q, 't_hi')).toContain('三日も早く')
    expect(textOf(q, 't_answer')).toContain('お盆のあと')
    expect(textOf(q, 't_answer')).toContain('八月の終わりごろ')
    for (const id of ['t_hi', 't_answer', 't_cost', 't_slip', 't_okage']) expect(textOf(q, id)).not.toMatch(/万円/)
    expect(textOf(q, 't_obon2')).toContain('横浜')
  })

  it('slip: the amounts in LINE gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_cost').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_cost_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles f-f, m-f, m-m; unreviewed or ai-checked; authoring minimums; day243.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day243.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day243-tanaka-line', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
