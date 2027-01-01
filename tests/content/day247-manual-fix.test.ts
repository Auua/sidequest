// Scripted playthrough of the real day247-manual-fix quest (content/quests/day247/manual-fix.yaml) with QuestRunner.
// Day 247, 昼 (Tue 3 Aug; all profiles; office): 高橋さん has rewritten the 手順書 from 林さん's notes and asks the
// player to check it; 林さん's button point — 井上さん may want bigger buttons; mailing 松田さん a promise is the slip
// (森課長 is reading the 提案書); 藤井さん doesn't want new people to get lost. Targets g-te-hoshii, g-naosu on nodes
// with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day247/manual-fix.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 247,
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

const TARGETS = ['grammar:g-te-hoshii', 'grammar:g-naosu']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, ok: 0 | 1, comment: 0 | 1, idea: 0 | 1 | 'slip0' | 'slip1', fujii: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'takahashi_ask'])
  expect(nodeOf(r)).toBe('c_ok')
  r.choose(ok)
  walk(r, ['manual', 'n_check'])
  expect(nodeOf(r)).toBe('c_comment')
  r.choose(comment)
  walk(r, ['takahashi_button', 'takahashi_inoue'])
  expect(nodeOf(r)).toBe('c_idea')
  if (idea === 'slip0' || idea === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_idea_again')
    r.choose(idea === 'slip0' ? 0 : 1)
  } else r.choose(idea)
  walk(r, ['takahashi_note', 'fujii', 'fujii_hoshii'])
  expect(nodeOf(r)).toBe('c_fujii')
  r.choose(fujii)
  walk(r, ['takahashi_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day247-manual-fix playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 1, 'slip0', 1],
    [1, 0, 'slip1', 0],
  ] as const)('ok %s, comment %s, idea %s, fujii %s: all targets taught; no flags', (ok, comment, idea, fujii) => {
    for (const q of quests) {
      const r = play(q, ok, comment, idea, fujii)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: promising 松田さん bigger buttons; c_idea_again keeps it internal with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_idea').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('松田さんに')
    const again = choiceOf(q, 'c_idea_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.etiquette).toBeUndefined()
      expect(o.text.raw).not.toContain('松田')
    }
    for (const id of ['c_ok', 'c_comment', 'c_fujii']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: the orange 取り消し button; nothing promised to the client; no costs', () => {
    const q = quests[0]!
    expect(textOf(q, 'manual')).toContain('「取り消し」ボタン（オレンジ）')
    expect(textOf(q, 'takahashi_slip')).toContain('約束')
    expect(textOf(q, 'takahashi_note')).toContain('お返事が来てから')
    expect(textOf(q, 'close')).toContain('社内メモ')
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/万円|税別/)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-te-hoshii': ['takahashi_ask', 'takahashi_inoue', 'fujii_hoshii'],
      'g-naosu': ['takahashi_ask', 'n_check'],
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

  it('day247.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day247.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day247-manual-fix', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
