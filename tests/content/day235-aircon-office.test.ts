// Scripted playthrough of the real day235-aircon-office quest (content/quests/day235/aircon-office.yaml) with QuestRunner.
// Day 235, 昼 (Thu 22 July, the first 猛暑日; all profiles; office): the office エアコン stops. Telling the intern 林さん
// she may go home without asking 部長 is the slip. Targets g-te-ita, g-sou-desu-yousou on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day235/aircon-office.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 235,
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

const TARGETS = ['grammar:g-te-ita', 'grammar:g-sou-desu-yousou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, check: 0 | 1, suggest: 0 | 1 | 'slip0' | 'slip1') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_hot', 'fujii_sound'])
  expect(nodeOf(r)).toBe('c_check')
  r.choose(check)
  walk(r, ['n_panel', 'takahashi_lunch', 'nakamura_copy', 'lin_reading', 'buchou_call', 'n_heat'])
  expect(nodeOf(r)).toBe('c_suggest')
  if (suggest === 'slip0' || suggest === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['buchou_slip'])
    expect(nodeOf(r)).toBe('c_suggest_again')
    r.choose(suggest === 'slip0' ? 0 : 1)
  } else r.choose(suggest)
  walk(r, ['buchou_decide', 'takahashi_server', 'n_move', 'lin_taichu', 'repair', 'buchou_after', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day235-aircon-office playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip0'],
    [1, 'slip1'],
  ] as const)('check %s, suggest %s: all targets taught; no flags', (check, suggest) => {
    for (const q of quests) {
      const r = play(q, check, suggest)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: sending the intern home; c_suggest_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_suggest').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('帰っていい')
    const again = choiceOf(q, 'c_suggest_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_check').options) expect(o.etiquette).toBeUndefined()
  })

  it('the first 猛暑日 (三十五度); the repairer at 四時; working again before 六時', () => {
    const q = quests[0]!
    expect(textOf(q, 'open')).toContain('猛暑日')
    expect(textOf(q, 'open')).toContain('三十五度')
    expect(textOf(q, 'buchou_call')).toContain('四時')
    expect(textOf(q, 'repair')).toContain('六時前')
    expect(textOf(q, 'buchou_decide')).toContain('五階の会議室')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-te-ita': ['takahashi_lunch', 'nakamura_copy', 'lin_reading', 'repair'],
      'g-sou-desu-yousou': ['buchou_call', 'takahashi_server', 'repair'],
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

  it('day235.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day235.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day235-aircon-office', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
