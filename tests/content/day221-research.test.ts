// Scripted playthrough of the real day221-research quest (content/quests/day221/research.yaml) with QuestRunner.
// Day 221, 昼 (Thu 8 July; all profiles; office): the player and 藤井さん look at three fictional booking pages for the
// phase 3 提案書 (due Fri 30 July; 打ち合わせ with 松田さん Wed 14 July 二時). Typed: the hotel's twelve steps. Pasting
// the screens into the proposal is the slip. Targets g-tochuu, g-yori-mushiro and g-hodo-degree on nodes with no
// variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day221/research.yaml', 'utf8')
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

const TARGETS = ['grammar:g-tochuu', 'grammar:g-yori-mushiro', 'grammar:g-hodo-degree']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, own: 0 | 1, idea: 0 | 1 | 'slip', answer: string, end: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_open', 'dentist', 'fujii_dentist', 'salon', 'n_salon', 'hotel', 'n_hotel'])
  expect(nodeOf(r)).toBe('q_steps')
  expect(r.submit('十一です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['fujii_hodo', 'fujii_timeout'])
  r.choose(own)
  walk(r, ['n_older'])
  if (idea === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_idea_again')
    r.choose(own)
  } else r.choose(idea)
  walk(r, ['fujii_mushiro', 'memo', 'takahashi'])
  r.choose(end)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day221-research playthrough', () => {
  it.each([
    [0, 0, '十二です', 0],
    [1, 1, '全部で12ステップです', 1],
    [0, 'slip', 'じゅうに', 1],
    [1, 'slip', '十二もありました', 0],
  ] as const)('own %s, idea %s, typed %s: all targets taught; no flags', (own, idea, answer, end) => {
    for (const q of quests) {
      const r = play(q, own, idea, answer, end)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: pasting the screens; c_idea_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_idea').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('そのまま提案書に貼')
    const again = choiceOf(q, 'c_idea_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: twelve with or without a counter; other numbers miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_steps' }, fresh())
    for (const ok of ['十二', '十二ステップです', '12個ありました', '十二画面です', '全部で十二です', '十二ページでした']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('fujii_hodo')
    }
    for (const bad of ['十一です', '十三です', '三つです', '五つです', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the hotel page shows twelve steps; the dates agree with phase 3', () => {
    const q = quests[0]!
    expect(textOf(q, 'hotel').split('→')).toHaveLength(12)
    expect(textOf(q, 'dentist').split('→')).toHaveLength(4)
    expect(textOf(q, 'open')).toContain('三十日')
    expect(textOf(q, 'memo')).toContain('十四日（水）二時')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-tochuu': ['fujii_hodo', 'fujii_timeout', 'memo', 'takahashi'],
      'g-yori-mushiro': ['fujii_mushiro', 'memo'],
      'g-hodo-degree': ['n_hotel', 'fujii_hodo'],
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

  it('day221.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day221.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day221-research', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
