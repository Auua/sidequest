// Scripted playthrough of the real day218-phase3 quest (content/quests/day218/phase3.yaml) with QuestRunner.
// Day 218, 昼 (Mon 5 July; all profiles; office): 部長 hands the player 森課長's request for an online-booking proposal;
// the 打ち合わせ with 松田さん on Wed 14 July at 二時; the 提案書 due Fri 30 July; 田中先輩's template; 高橋さん's worry
// about older customers. Promising 松田さん the autumn is the slip. Targets g-yotei, g-no-dewa-nai-ka and g-niyotte on
// nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day218/phase3.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 218,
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

const TARGETS = ['grammar:g-yotei', 'grammar:g-no-dewa-nai-ka', 'grammar:g-niyotte']

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, accept: 0 | 1, next: 0 | 1 | 'slip', again: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'bucho_call', 'mail', 'bucho_you', 'bucho_plan'])
  expect(nodeOf(r)).toBe('c_accept')
  r.choose(accept)
  walk(r, ['n_idea', 'bucho_file', 'n_file', 'takahashi_in', 'takahashi_fix', 'takahashi_worry', 'bucho_phone', 'n_inoue'])
  expect(nodeOf(r)).toBe('c_next')
  if (next === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bucho_slip'])
    expect(nodeOf(r)).toBe('c_next_again')
    r.choose(again)
  } else r.choose(next)
  walk(r, ['bucho_good', 'takahashi_help', 'techo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day218-phase3 playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 0],
    [0, 'slip', 0],
    [1, 'slip', 1],
  ] as const)('accept %s, next %s (again %s): all targets taught; no flags', (accept, next, again) => {
    for (const q of quests) {
      const r = play(q, accept, next, again)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the slip: promising 松田さん the autumn; c_next_again offers the two other replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_next').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('秋から始められます')
    const again = choiceOf(q, 'c_next_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('the dates agree everywhere: 打ち合わせ Wed 14 July 二時, proposal Fri 30 July; nothing promised', () => {
    const q = quests[0]!
    expect(textOf(q, 'mail')).toContain('七月十四日（水）午後二時から')
    expect(textOf(q, 'mail')).toContain('検討の段階')
    expect(textOf(q, 'bucho_plan')).toContain('十四日の水曜日、二時から')
    expect(textOf(q, 'bucho_plan')).toContain('三十日の金曜日に出す予定')
    expect(textOf(q, 'techo')).toContain('七月十四日（水）二時')
    expect(textOf(q, 'techo')).toContain('七月三十日（金）提案書を出す予定')
    expect(textOf(q, 'bucho_good')).toContain('何も約束しない')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id), id).not.toMatch(/[0-9０-９]+円|万円/)
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-yotei': ['bucho_plan', 'takahashi_fix', 'techo'],
      'g-no-dewa-nai-ka': ['takahashi_worry', 'n_inoue'],
      'g-niyotte': ['n_idea', 'n_file'],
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

  it('day218.yaml: the office slot is at 昼, first, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day218.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day218-phase3', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
