// Scripted playthrough of the real day221-super quest (content/quests/day221/super.yaml) with QuestRunner.
// Day 221, 夕方 (Thu 8 July; all profiles; slot super): summer vegetables on the way home in the rain. Peeling the corn
// husk is the slip. Typed: how many cobs (三本 → next; fewer and more are branches, all fine). Targets g-tochuu,
// g-hodo-degree (and g-yori-mushiro) on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day221/super.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 221,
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

const TARGETS = ['grammar:g-tochuu', 'grammar:g-hodo-degree', 'grammar:g-yori-mushiro']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, corn: 0 | 1 | 'slip', answer: string, after: string, dinner: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'corner', 'n_plan', 'tenin_hello'])
  expect(nodeOf(r)).toBe('c_corn')
  if (corn === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tenin_slip'])
    expect(nodeOf(r)).toBe('c_corn_again')
    r.choose(0)
  } else r.choose(corn)
  walk(r, ['tenin_hige'])
  expect(nodeOf(r)).toBe('q_count')
  expect(r.submit('十本ください')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [after, 'tenin_tip', 'n_rice', 'n_heavy', 'n_rain'])
  r.choose(dinner)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day221-super playthrough', () => {
  it.each([
    [0, '三本ください', 'tenin_three', 0],
    [1, '一本ください', 'tenin_fewer', 1],
    ['slip', '2本お願いします', 'tenin_fewer', 0],
    [1, '四本ください', 'tenin_more', 1],
    ['slip', 'さんぼん', 'tenin_three', 1],
  ] as const)('corn %s, typed %s → %s: all targets taught; no flags', (corn, answer, after, dinner) => {
    for (const q of quests) {
      const r = play(q, corn, answer, after, dinner)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: peeling the husk; c_corn_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_corn').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('皮を少しむいて')
    const again = choiceOf(q, 'c_corn_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: three is the deal; one, two and four to six are branches; others miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_count' }, fresh())
    const cases: [string, string][] = [
      ['三本', 'tenin_three'], ['三本でお願いします', 'tenin_three'], ['三つください', 'tenin_three'],
      ['一本だけください', 'tenin_fewer'], ['二本にします', 'tenin_fewer'], ['これをください', 'tenin_fewer'],
      ['五本ください', 'tenin_more'], ['六本お願いします', 'tenin_more'],
    ]
    for (const [ok, next] of cases) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe(next)
    }
    for (const bad of ['十本ください', 'はい', 'いりません']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the corner prices agree with the 店員', () => {
    const q = quests[0]!
    expect(textOf(q, 'corner')).toContain('三本で　三百四十八円')
    expect(textOf(q, 'tenin_three')).toContain('三百四十八円')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-tochuu': ['open', 'n_rice', 'n_rain'],
      'g-hodo-degree': ['n_heavy', 'n_rain'],
      'g-yori-mushiro': ['tenin_tip'],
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

  it('day221.yaml: the super slot is at 夕方, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day221.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day221-super', location: 'super', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
