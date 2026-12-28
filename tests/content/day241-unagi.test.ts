// Scripted playthrough of the real day241-unagi quest (content/quests/day241/unagi.yaml) with QuestRunner.
// Day 241, 夜 (Wed 28 July; all profiles; station away washokuya): a welcome うなぎ dinner for 林さん at はなみずき with
// 藤井さん and 鈴木さん (not a 丑の日). Typed: the player's うな重 (竹 → next; 松 and 梅 are branches, all fine). Asking
// for it quicker is the slip. Targets g-goro, g-ndesuga, g-te-kudasaimasu on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day241/unagi.yaml', 'utf8')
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

const TARGETS = ['grammar:g-goro', 'grammar:g-ndesuga', 'grammar:g-te-kudasaimasu']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, explain: 0 | 1, answer: string, after: string[], wait: 0 | 1 | 'slip0' | 'slip1', bill: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_name', 'suzuki_door', 'staff_seat', 'menu', 'lin_q'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(explain)
  walk(r, ['fujii_ume', 'suzuki_take', 'lin_take', 'staff_ask'])
  expect(nodeOf(r)).toBe('order')
  expect(r.submit('うな重をください')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [...after, 'staff_time'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip0' || wait === 'slip1') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_slip'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(wait === 'slip0' ? 0 : 1)
  } else r.choose(wait)
  walk(r, ['lin_taiwan', 'n_ushi', 'n_served', 'staff_sansho', 'lin_eat', 'staff_warabi', 'lin_warabi'])
  expect(nodeOf(r)).toBe('c_bill')
  r.choose(bill)
  walk(r, ['suzuki_thanks', 'n_leave', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day241-unagi playthrough', () => {
  it.each([
    [0, '竹をお願いします', [], 0, 0],
    [1, '松にします', ['b_matsu'], 1, 1],
    [0, '梅でお願いします', ['b_ume'], 'slip0', 1],
    [1, '林さんと同じので', [], 'slip1', 0],
  ] as const)('explain %s, typed %s: all targets taught; no flags', (explain, answer, after, wait, bill) => {
    for (const q of quests) {
      const r = play(q, explain, answer, [...after], wait, bill)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: asking for it quicker; c_wait_again offers two replies with no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('早くできませんか')
    const again = choiceOf(q, 'c_wait_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    for (const id of ['c_explain', 'c_bill']) for (const o of choiceOf(q, id).options) expect(o.etiquette, id).toBeUndefined()
  })

  it('typed: 竹 is next; 松 and 梅 are branches; others miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'order' }, fresh())
    const cases: [string, string][] = [
      ['竹', 'staff_time'], ['竹で', 'staff_time'], ['竹にします', 'staff_time'], ['私も竹で', 'staff_time'], ['竹のうな重を一つください', 'staff_time'],
      ['松', 'b_matsu'], ['松をお願いします', 'b_matsu'], ['うな重の松をください', 'b_matsu'],
      ['梅', 'b_ume'], ['梅にします', 'b_ume'], ['藤井さんと同じので', 'b_ume'],
    ]
    for (const [ok, next] of cases) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe(next)
    }
    for (const bad of ['うな重をください', 'うなぎをください', '同じので', 'はい', '竹と梅']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('story facts: the menu prices, はなみずき, not a 丑の日, the time, the four of them; 林さん りんさん', () => {
    const q = quests[0]!
    const menu = textOf(q, 'menu')
    for (const s of ['松（うなぎ一尾）　四千八百円', '竹（うなぎ四分の三尾）　三千八百円', '梅（うなぎ半尾）　二千九百円', '三十分']) expect(menu).toContain(s)
    expect(textOf(q, 'open')).toContain('はなみずき')
    expect(textOf(q, 'open')).toContain('四人')
    expect(textOf(q, 'n_ushi')).toContain('今日は丑の日じゃない')
    expect(textOf(q, 'staff_time')).toContain('七時半ごろ')
    expect(parseQuestYaml(SRC).readings?.['林さん']).toBe('りんさん')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-goro': ['staff_time', 'n_served', 'close'],
      'g-ndesuga': ['suzuki_door', 'lin_q'],
      'g-te-kudasaimasu': ['lin_warabi', 'n_leave'],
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

  it('day241.yaml: the dinner is the second slot, at the station, away washokuya, 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day241.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day241-unagi', location: 'station', away: 'washokuya', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
