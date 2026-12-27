// Scripted playthrough of the real day222-bonus quest (content/quests/day222/bonus.yaml) with QuestRunner.
// Day 222, 昼 (Fri 9 July; all profiles; office): the 賞与明細 on the portal (D C). Asking 鈴木さん's amount is the slip.
// 高橋さん invites them to まるや at 七時; 藤井さん packs for 仙台; 部長 has a family promise. Targets g-zo,
// g-anmari-kara and g-kurai-da on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day222/bonus.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 222,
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

const TARGETS = ['grammar:g-zo', 'grammar:g-anmari-kara', 'grammar:g-kurai-da']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, explain: 0 | 1 | 'slip', invite: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou', 'n_portal', 'meisai', 'n_read', 'suzuki_shock', 'suzuki_last'])
  expect(nodeOf(r)).toBe('c_explain')
  if (explain === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['takahashi_slip'])
    expect(nodeOf(r)).toBe('c_explain_again')
    r.choose(invite)
  } else r.choose(explain)
  walk(r, ['suzuki_thanks', 'takahashi_kurai', 'fujii_first', 'takahashi_zo', 'takahashi_invite', 'fujii_sorry', 'buchou_no'])
  r.choose(invite)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day222-bonus playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('explain %s, invite %s: all targets taught; no flags', (explain, invite) => {
    for (const q of quests) {
      const r = play(q, explain, invite)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: asking his amount; c_explain_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_explain').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('いくらでしたか')
    const again = choiceOf(q, 'c_explain_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the 明細 adds up', () => {
    const t = textOf(quests[0]!, 'meisai')
    const yen = (label: string) => Number((t.match(new RegExp(`${label}　([0-9,]+)円`))?.[1] ?? 'x').replace(/,/g, ''))
    const gross = yen('支給額')
    const ded = ['健康保険', '厚生年金', '雇用保険', '所得税'].map(yen)
    expect(gross).toBe(450000)
    expect(ded.reduce((a, b) => a + b, 0)).toBe(yen('控除合計'))
    expect(gross - yen('控除合計')).toBe(Number((t.match(/【差引支給額】([0-9,]+)円/)?.[1] ?? 'x').replace(/,/g, '')))
    expect(t).toContain('七月九日（金）')
  })

  it('tonight: まるや at 七時 for three; 藤井さん packs, 部長 has a promise; the proposal is due on the 30th', () => {
    const q = quests[0]!
    expect(textOf(q, 'takahashi_invite')).toContain('七時')
    expect(textOf(q, 'fujii_sorry')).toContain('荷造り')
    expect(textOf(q, 'buchou_no')).toContain('三人で')
    expect(textOf(q, 'buchou')).toContain('三十日の提案書')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-zo': ['buchou', 'takahashi_zo', 'buchou_no'],
      'g-anmari-kara': ['suzuki_shock', 'fujii_first'],
      'g-kurai-da': ['takahashi_kurai', 'fujii_first'],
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

  it('day222.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day222.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day222-bonus', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
