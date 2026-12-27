// Scripted playthrough of the real day225-suzuki-teach quest (content/quests/day225/suzuki-teach.yaml) with QuestRunner.
// Day 225, 昼 (Mon 12 July; all profiles): 鈴木さん's study plan for 藤井さん's October exam; taking the plan over is
// the slip. Targets g-ryou-wa, g-ni-shitagatte and g-dono-kurai on nodes with no variant. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day225/suzuki-teach.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 225,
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

const TARGETS = ['grammar:g-ryou-wa', 'grammar:g-ni-shitagatte', 'grammar:g-dono-kurai']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, plan: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_ask', 'fujii_autumn'])
  r.choose(a)
  walk(r, ['suzuki_shy', 'fujii_dono', 'suzuki_months', 'plan', 'suzuki_min', 'fujii_worry', 'suzuki_kakomon'])
  expect(nodeOf(r)).toBe('c_plan')
  if (plan === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['suzuki_slip'])
    expect(nodeOf(r)).toBe('c_plan_again')
    r.choose(a)
  } else r.choose(plan)
  walk(r, ['suzuki_shitagatte', 'fujii_shitagatte', 'n_red'])
  r.choose(a)
  walk(r, ['fujii_close', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day225-suzuki-teach playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('plan %s, choices %s: all targets taught; no flags', (plan, a) => {
    for (const q of quests) {
      const r = play(q, plan, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the plan (controller ruling): October, thirty minutes a weekday, an hour at weekends, past papers from August', () => {
    const q = quests[0]!
    const plan = textOf(q, 'plan')
    for (const s of ['十月', '少なくとも一日三十分は', '週末：一時間', '八月から：過去問']) expect(plan).toContain(s)
    expect(textOf(q, 'fujii_autumn')).toContain('秋の試験')
    expect(textOf(q, 'fujii_autumn')).not.toContain('基本情報')
  })

  it('the slip: taking the plan over; c_plan_again offers only apologies that keep his plan', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_plan').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('作り直します')
    const again = choiceOf(q, 'c_plan_again').options
    expect(again).toHaveLength(2)
    for (const o of again) {
      expect(o.text.raw).toContain('ごめんなさい')
      expect(o.text.raw).not.toContain('作り直')
    }
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ryou-wa': ['plan', 'suzuki_min', 'suzuki_kakomon'],
      'g-ni-shitagatte': ['suzuki_shitagatte', 'fujii_shitagatte'],
      'g-dono-kurai': ['fujii_dono', 'fujii_worry'],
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
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day225.yaml: the suzuki-teach slot is the first, at the office at 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day225.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day225-suzuki-teach', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
