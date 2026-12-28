// Scripted playthrough of the real day234-office-rules quest (content/quests/day234/office-rules.yaml) with QuestRunner.
// Day 234, 昼 (Wed 21 July, 土用の丑の日; all profiles; office): the player takes the intern 林さん through the office
// rules. Saying one sheet of client material is fine to take home is the slip. Targets g-nai-to-ikenai, g-cha-ikenai,
// g-ru-hitsuyou on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day234/office-rules.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 234,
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

const TARGETS = ['grammar:g-nai-to-ikenai', 'grammar:g-cha-ikenai', 'grammar:g-ru-hitsuyou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, lunch: 0 | 1, door: 0 | 1, home: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_ask', 'rules', 'lin_lunch'])
  expect(nodeOf(r)).toBe('c_lunch')
  r.choose(lunch)
  walk(r, ['buchou_lend', 'lin_nod', 'n_door', 'lin_forgot', 'n_self'])
  expect(nodeOf(r)).toBe('c_door')
  r.choose(door)
  walk(r, ['takahashi_tsure', 'takahashi_lock', 'n_desk', 'lin_home'])
  expect(nodeOf(r)).toBe('c_home')
  if (home === 'slip0' || home === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['buchou_slip'])
    expect(nodeOf(r)).toBe('c_home_again')
    r.choose(home === 'slip0' ? 0 : 1)
  } else r.choose(home)
  walk(r, ['lin_sorry', 'fujii_early', 'lin_thanks', 'nakamura_unagi', 'lin_taiwan', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day234-office-rules playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 1, 'slip0'],
    [1, 0, 'slip1'],
  ] as const)('lunch %s, door %s, home %s: all targets taught; no flags', (lunch, door, home) => {
    for (const q of quests) {
      const r = play(q, lunch, door, home)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: one sheet is fine; c_home_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_home').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('一枚だけなら')
    const again = choiceOf(q, 'c_home_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_lunch', 'c_door']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('the rules sheet has the five rules; 林さん is read りんさん; today is 土用の丑の日', () => {
    const q = quests[0]!
    const rules = textOf(q, 'rules')
    for (const s of ['入館カード', '貸さない', '自分のカードをかざす', 'ロック', '持ち出さない', '最後の日']) expect(rules).toContain(s)
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
    expect(textOf(q, 'nakamura_unagi')).toContain('土用の丑の日')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-nai-to-ikenai': ['buchou_ask', 'lin_lunch'],
      'g-cha-ikenai': ['buchou_lend', 'n_self'],
      'g-ru-hitsuyou': ['takahashi_lock', 'fujii_early'],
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

  it('day234.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day234.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day234-office-rules', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
