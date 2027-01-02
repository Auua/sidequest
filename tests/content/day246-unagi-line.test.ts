// Scripted playthrough of the real day246-unagi-line quest (content/quests/day246/unagi-line.yaml) with QuestRunner.
// Day 246, 夜 (Mon 2 Aug, the 二の丑; all profiles; phone): 藤井さん's LINE — a half-price 台湾産 うなぎ; the news
// queues; why there are two 丑の日; the 21st and はなみずき; doubting the half-price eel is the slip. Targets
// g-ni-yoru-to, g-wake-da on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day246/unagi-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 246,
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

const TARGETS = ['grammar:g-ni-yoru-to', 'grammar:g-wake-da']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, react: 0 | 1, c21: 0 | 1, tip: 0 | 1 | 'slip0' | 'slip1', bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_photo'])
  expect(nodeOf(r)).toBe('c_react')
  r.choose(react)
  walk(r, ['f_price', 'n_wake', 'f_news', 'f_why', 'n_two', 'n_21'])
  expect(nodeOf(r)).toBe('c_21')
  r.choose(c21)
  walk(r, ['f_hanamizuki', 'f_how'])
  expect(nodeOf(r)).toBe('c_tip')
  if (tip === 'slip0' || tip === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('c_tip_again')
    r.choose(tip === 'slip0' ? 0 : 1)
  } else r.choose(tip)
  walk(r, ['f_thanks'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day246-unagi-line playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 1, 'slip0', 1],
    [1, 0, 'slip1', 0],
  ] as const)('react %s, c21 %s, tip %s, bye %s: all targets taught; no flags', (react, c21, tip, bye) => {
    for (const q of quests) {
      const r = play(q, react, c21, tip, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: doubting the half-price eel; c_tip_again offers the two tips with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_tip').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('半額のうなぎって')
    const again = choiceOf(q, 'c_tip_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    expect(again[0]?.text.raw).toContain('フライパン')
    expect(again[1]?.text.raw).toContain('うな丼')
    for (const id of ['c_react', 'c_21', 'c_bye']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: 21 July + 12 days = 2 August; the 21st prices; a phone scene for every profile', () => {
    const q = quests[0]!
    const src = parseQuestYaml(SRC)
    expect(src.presentation).toBe('phone')
    expect(textOf(q, 'f_price')).toContain('千九百八十円が、九百九十円')
    expect(textOf(q, 'f_price')).toContain('台湾産')
    expect(textOf(q, 'f_why')).toContain('十二日に一回')
    expect(textOf(q, 'n_two')).toContain('七月二十一日の十二日あとが、八月二日')
    expect(textOf(q, 'n_21')).toContain('最後の国産')
    expect(textOf(q, 'n_21')).toContain('はなみずき')
    expect(src.readings?.['林さん']).toBe('りんさん')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ni-yoru-to': ['f_news'],
      'g-wake-da': ['n_wake', 'n_two'],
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

  it('day246.yaml: the home slot is at 夜, after the office slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day246.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day246-mori-reading' })
    expect(day.slots[1]).toEqual({ quest: 'day246-unagi-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
