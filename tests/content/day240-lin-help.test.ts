// Scripted playthrough of the real day240-lin-help quest (content/quests/day240/lin-help.yaml) with QuestRunner.
// Day 240, 夕方 (Tue 27 July; all profiles; office): 林さん asks about keigo for Thursday's presentation and Friday's
// thank-you (ご指導, ご質問はございますか, ご連絡ください). Offering to rewrite her whole greeting is the slip; she is never
// corrected. Targets g-go-kango, g-gozaimasu, g-o-kudasai on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day240/lin-help.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 240,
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

const TARGETS = ['grammar:g-go-kango', 'grammar:g-gozaimasu', 'grammar:g-o-kudasai']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

type Pick = 0 | 1
const play = (q: CompiledQuest, ok: Pick, q1: Pick, q2: Pick, q3: Pick | 'slip0' | 'slip1', end: Pick) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'lin_time', 'lin_ask'])
  expect(nodeOf(r)).toBe('c_ok')
  r.choose(ok)
  walk(r, ['n_draft', 'lin_q1'])
  r.choose(q1)
  walk(r, ['lin_q1_ok', 'lin_q2'])
  r.choose(q2)
  walk(r, ['lin_q2_ok', 'lin_q3'])
  expect(nodeOf(r)).toBe('c_q3')
  if (q3 === 'slip0' || q3 === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['lin_own'])
    expect(nodeOf(r)).toBe('c_q3_again')
    r.choose(q3 === 'slip0' ? 0 : 1)
  } else r.choose(q3)
  walk(r, ['lin_q3_ok', 'lin_oru', 'n_oru', 'lin_worry'])
  expect(nodeOf(r)).toBe('c_end')
  r.choose(end)
  walk(r, ['fujii_jiayou', 'lin_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day240-lin-help playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 1, 1, 1, 1],
    [0, 1, 0, 'slip0', 1],
    [1, 0, 1, 'slip1', 0],
  ] as const)('ok %s, q1 %s, q2 %s, q3 %s, end %s: all targets taught; no flags', (ok, q1, q2, q3, end) => {
    for (const q of quests) {
      const r = play(q, ok, q1, q2, q3, end)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: rewriting her whole greeting; c_q3_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_q3').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('全部')
    const again = choiceOf(q, 'c_q3_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_ok', 'c_q1', 'c_q2', 'c_end']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('林さん is read りんさん; her presentation covers the three ruling topics; her slip stays uncorrected', () => {
    const q = quests[0]!
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
    const draft = textOf(q, 'n_draft')
    for (const s of ['三分', '報連相', '会社のルール', '予約システム']) expect(draft).toContain(s)
    expect(textOf(q, 'lin_worry')).toContain('難しいだと思います')
    // No line after her slip comments on it.
    for (const id of ['c_end', 'fujii_jiayou', 'lin_thanks', 'close']) expect(textOf(q, id)).not.toContain('難しい')
    for (const o of choiceOf(q, 'c_end').options) expect(o.text.raw).not.toContain('難しい')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-go-kango': ['lin_q1_ok', 'lin_q2_ok', 'lin_q3_ok'],
      'g-gozaimasu': ['lin_time', 'lin_q2_ok'],
      'g-o-kudasai': ['lin_q3_ok', 'lin_thanks'],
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

  it('day240.yaml: the office 夕方 slot follows the 見積書, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day240.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day240-mitsumori', location: 'office', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day240-lin-help', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
