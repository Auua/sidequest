// Scripted playthrough of the real day235-yamaguchi quest (content/quests/day235/yamaguchi.yaml) with QuestRunner.
// Day 235, 夜 (Thu 22 July, the first 猛暑日; all profiles; home): 山口さん on the library's first summer-holiday day.
// Calling the children noisy is the slip. Reads summer_book (chizu | asagohan | kawa; unset → n_book). Targets
// g-te-ita, g-ru-hitsuyou on nodes with no variant. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day235/yamaguchi.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 235,
  completedToday: [],
  taughtToday: [],
  flags,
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

const TARGETS = ['grammar:g-te-ita', 'grammar:g-ru-hitsuyou']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, book: string | undefined, hello: 0 | 1, kansou: 0 | 1 | 'slip0' | 'slip1', borrow: 0 | 1) => {
  const flags: StoryState['flags'] = book === undefined ? {} : { summer_book: book }
  const r = new QuestRunner(q, fresh({ ...flags }))
  walk(r, ['open', 'y_hello'])
  expect(nodeOf(r)).toBe('c_hello')
  r.choose(hello)
  walk(r, ['y_yesterday', 'y_kids', 'y_girl', 'y_kanchou'])
  expect(nodeOf(r)).toBe('c_kansou')
  if (kansou === 'slip0' || kansou === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['y_slip'])
    expect(nodeOf(r)).toBe('c_kansou_again')
    r.choose(kansou === 'slip0' ? 0 : 1)
  } else r.choose(kansou)
  walk(r, ['y_lively'])
  const n = { chizu: 'n_chizu', asagohan: 'n_asagohan', kawa: 'n_kawa' }[book ?? ''] ?? 'n_book'
  walk(r, [n])
  expect(nodeOf(r)).toBe('c_borrow')
  r.choose(borrow)
  walk(r, ['y_early', 'y_uchiwa', 'close'])
  expect(r.view().kind).toBe('end')
  return { r, flags }
}

describe('day235-yamaguchi playthrough', () => {
  it.each([
    ['chizu', 0, 0, 0],
    ['asagohan', 1, 1, 1],
    ['kawa', 0, 'slip0', 1],
    [undefined, 1, 'slip1', 0],
  ] as const)('summer_book %s, hello %s, kansou %s: all targets taught; flags unchanged', (book, hello, kansou, borrow) => {
    for (const q of quests) {
      const { r, flags } = play(q, book, hello, kansou, borrow)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('each summer book line names its book', () => {
    const q = quests[0]!
    expect(textOf(q, 'n_chizu')).toContain('『夏休みの地図』')
    expect(textOf(q, 'n_asagohan')).toContain('『ひとり旅の朝ごはん』')
    expect(textOf(q, 'n_kawa')).toContain('『川の音を聞く』')
    expect(textOf(q, 'n_book')).not.toContain('『')
  })

  it('the slip: calling the children noisy; c_kansou_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_kansou').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('うるさそう')
    const again = choiceOf(q, 'c_kansou_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_hello', 'c_borrow']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('Thursday is her day off; yesterday (Wednesday) was the first summer-holiday workday', () => {
    const q = quests[0]!
    expect(textOf(q, 'y_yesterday')).toContain('今日は木曜日だから、私はお休み')
    expect(textOf(q, 'y_yesterday')).toContain('最初の水曜日')
    expect(textOf(q, 'y_early')).toContain('十時の読み聞かせの会')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-te-ita': ['y_yesterday', 'y_kids', 'y_girl'],
      'g-ru-hitsuyou': ['y_kanchou', 'y_early'],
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

  it('day235.yaml: the yamaguchi slot is at 夜, after the office, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day235.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day235-yamaguchi', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
