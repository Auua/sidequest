// Scripted playthrough of the real day225-booking-plan quest (content/quests/day225/booking-plan.yaml) with QuestRunner.
// Day 225, 夜 (Mon 12 July; all profiles): the night before the お盆 seats go on sale; the app login, 健太さん's tips;
// starting a night call without asking if it's a good time is the slip. Targets g-dono-kurai and g-ni-shitagatte on
// nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day225/booking-plan.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 225,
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

const TARGETS = ['grammar:g-dono-kurai', 'grammar:g-ni-shitagatte']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, call: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_login', 'n_reset', 'n_dono'])
  expect(nodeOf(r)).toBe('c_call')
  if (call === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['kenta_slip'])
    expect(nodeOf(r)).toBe('c_call_again')
    r.choose(a)
  } else r.choose(call)
  walk(r, ['kenta_ok'])
  r.choose(a)
  walk(r, ['kenta_ten', 'kenta_login'])
  r.choose(a)
  walk(r, ['kenta_erai', 'kenta_train'])
  r.choose(a)
  walk(r, ['kenta_window', 'kenta_screen'])
  r.choose(a)
  walk(r, ['kenta_bye', 'memo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day225-booking-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('call %s, choices %s: all targets taught; no flags', (call, a) => {
    for (const q of quests) {
      const r = play(q, call, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the memo (controller ruling): after the 朝会 at 十時十五分; the 九時十二分 on the 13th; back the 16th at 三時二十分', () => {
    const q = quests[0]!
    const memo = textOf(q, 'memo')
    for (const s of ['十時十五分', '朝会のあと', '八月十三日', '九時十二分発', '通路側', '十六日', '三時二十分発']) expect(memo).toContain(s)
    expect(textOf(q, 'open')).toContain('明日の十時')
    for (const o of choiceOf(q, 'c_train').options) expect(o.text.raw).toContain('九時十二分')
  })

  it('the slip: no "is now OK?" at night; c_call_again offers only apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    for (const o of opts.slice(0, 2)) expect(o.text.raw).toMatch(/ごめん/)
    const again = choiceOf(q, 'c_call_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('ごめん')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-dono-kurai': ['n_dono', 'kenta_ten'],
      'g-ni-shitagatte': ['n_reset', 'kenta_screen'],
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
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day225.yaml: the booking-plan slot is the second, at home at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day225.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day225-booking-plan', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
