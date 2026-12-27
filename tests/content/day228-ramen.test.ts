// Scripted playthrough of the real day228-ramen quest (content/quests/day228/ramen.yaml) with QuestRunner.
// Day 228, 夜 七時 at the ramen shop (Thu 15 July; all profiles): 藤井さん, 鈴木さん and the player celebrate her first
// call. The ticket machine is broken, so the 店員 takes orders at the table (ご注文は？). Typed: the player's order (any
// menu item; a 冷やし中華 order → b_same). 「ご注文、いいですか」 is the slip. Targets g-gochuumon-wa, g-wo-kudasai and
// g-tatte on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day228/ramen.yaml', 'utf8')
const TARGETS = ['g-gochuumon-wa', 'g-wo-kudasai', 'g-tatte']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 228,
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

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, call: 0 | 1 | 'slip', typed: string, after: string[], a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_callback', 'notice', 'menu', 'suzuki_hot', 'fujii_hiyashi'])
  expect(nodeOf(r)).toBe('c_call')
  if (call === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_call'])
    expect(nodeOf(r)).toBe('c_call_again')
    r.choose(a)
  } else r.choose(call)
  walk(r, ['staff_ask', 'suzuki_order', 'fujii_order'])
  expect(nodeOf(r)).toBe('order')
  for (const w of ['はい', '醤油をください', '餃子を一つください', 'カレーを一つください']) expect(r.submit(w), w).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [...after, 'staff_confirm', 'bowls', 'fujii_cold', 'fujii_dad'])
  r.choose(a)
  walk(r, ['fujii_thanks'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day228-ramen playthrough', () => {
  it.each([
    [0, '醤油ラーメンを一つください', [], 0],
    [1, '味噌ラーメンの大盛りを一つと餃子を一つください', [], 1],
    ['slip', 'つけ麺でお願いします', [], 0],
    [0, '冷やし中華を一つください', ['b_same'], 1],
    ['slip', 'ひやしちゅうかをひとつください', ['b_same'], 0],
  ] as const)('call %s, typed %s: all targets taught; no flags', (call, typed, after, a) => {
    for (const q of quests) {
      const r = play(q, call, typed, [...after], a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('every dish, size, topping and side on the menu can be ordered', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'order' }, fresh())
    for (const d of ['ラーメン', '醤油ラーメン', '味噌ラーメン', 'つけ麺'])
      for (const m of [d, `${d}の大盛り`, `${d}に味玉`, `${d}にチャーシュー`])
        for (const side of ['', 'と餃子を一つ', 'とライスを一つ']) {
          const r = at()
          expect(r.submit(`${m}を一つ${side}ください`), `${m}${side}`).toEqual({ correct: true })
          expect(nodeOf(r)).toBe('staff_confirm')
        }
    for (const m of ['冷やし中華', '冷やし中華の大盛り', '冷やし中華に味玉', '冷やし中華にチャーシュー']) {
      const r = at()
      expect(r.submit(`${m}を一つください`), m).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('b_same')
    }
  })

  it('the slip: ご on her own order; c_call_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ご注文、いいですか')
    const again = choiceOf(q, 'c_call_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-gochuumon-wa': ['staff_ask', 'staff_confirm'],
      'g-wo-kudasai': ['suzuki_order', 'fujii_order'],
      'g-tatte': ['suzuki_hot', 'fujii_dad'],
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
    expect(SRC).not.toContain('variants:')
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

  it('day228.yaml: the ramen slot at 夜, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day228.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day228-ramen', location: 'ramen', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
