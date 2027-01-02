// Scripted playthrough of the real day241-matsuda-call quest (content/quests/day241/matsuda-call.yaml) with QuestRunner.
// Day 241, 昼 (Wed 28 July; all profiles; office): 松田さん phones about the 提案書 sent yesterday; phone booking stays;
// 森課長 reads it next week; the answer after お盆, around the end of August. Asking for an answer before お盆 is the
// slip. 林さん asks why 部長 was 「山本」 on the phone. Targets g-te-kudasaimasu, g-ndesuga, g-goro on nodes with no
// variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day241/matsuda-call.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 241,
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

const TARGETS = ['grammar:g-te-kudasaimasu', 'grammar:g-ndesuga', 'grammar:g-goro']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, thanks: 0 | 1, phone: 0 | 1, when: 0 | 1 | 'slip0' | 'slip1', explain: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_ring', 'matsuda_hi'])
  expect(nodeOf(r)).toBe('c_thanks')
  r.choose(thanks)
  walk(r, ['matsuda_q'])
  expect(nodeOf(r)).toBe('c_phone')
  r.choose(phone)
  walk(r, ['matsuda_relief', 'matsuda_mori', 'matsuda_when'])
  expect(nodeOf(r)).toBe('c_when')
  if (when === 'slip0' || when === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['matsuda_slip'])
    expect(nodeOf(r)).toBe('c_when_again')
    r.choose(when === 'slip0' ? 0 : 1)
  } else r.choose(when)
  walk(r, ['matsuda_bye', 'n_hangup', 'report', 'buchou', 'memo', 'lin_q'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(explain)
  walk(r, ['lin_see', 'buchou_lin', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day241-matsuda-call playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 1, 'slip0', 1],
    [1, 0, 'slip1', 0],
  ] as const)('thanks %s, phone %s, when %s, explain %s: all targets taught; no flags', (thanks, phone, when, explain) => {
    for (const q of quests) {
      const r = play(q, thanks, phone, when, explain)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: asking for the answer before お盆; c_when_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_when').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('お盆の前に')
    const again = choiceOf(q, 'c_when_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_thanks', 'c_phone', 'c_explain']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('story facts: sent early, phone booking stays, 森課長 next week, answer after お盆; nothing promised; 林さん りんさん', () => {
    const q = quests[0]!
    expect(textOf(q, 'matsuda_hi')).toContain('早めにお送りいただいて')
    expect(textOf(q, 'matsuda_q')).toContain('電話の予約も、今までどおり')
    expect(textOf(q, 'matsuda_mori')).toContain('来週')
    expect(textOf(q, 'matsuda_when')).toContain('八月の終わりごろ')
    expect(textOf(q, 'n_hangup')).toContain('何も約束はしていない')
    expect(textOf(q, 'n_hangup')).toContain('山本にも申し伝えます')
    expect(textOf(q, 'memo')).toContain('七月二十七日（火）送付')
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
    // no 丑の日 and no costs in this call
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/丑の日|万円/)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-te-kudasaimasu': ['report', 'lin_see'],
      'g-ndesuga': ['matsuda_q', 'lin_q'],
      'g-goro': ['matsuda_when', 'report', 'memo'],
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

  it('day241.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day241.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day241-matsuda-call', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
