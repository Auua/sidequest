// Scripted playthrough of the real day250-haruto-line quest (content/quests/day250/haruto-line.yaml). Day 250, 夜 at
// home (Fri 6 August; profile f-m; phone): ハルト before お盆 — to take his お盆 break properly (ためには) he must put
// every order through next week, so Saturday too (行くしかない); asking him to skip Saturday is the slip; her weekend
// (宅配便, 父's present); a whole week apart, then お盆 (がまんするしかない); his 若葉台 墓参り on the 13th; photos of
// the 田んぼ; they meet after the 16th (no date). Repeats g-tame-ni-wa, g-shika-nai. partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day250/haruto-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 250,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  quests.push(await compileFixture(SRC, 'f-m'))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, sat: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_busy', 'h_sat'])
  expect(nodeOf(r)).toBe('c_sat')
  if (sat === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_sat_again')
    r.choose(a)
  } else r.choose(sat)
  walk(r, ['h_weekend'])
  r.choose(a)
  walk(r, ['h_apart', 'h_wakaba'])
  r.choose(a)
  walk(r, ['h_photo'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day250-haruto-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, saturday %s: partner +1, repeats taught, no flags', (a, sat) => {
    const r = play(quests[0] as CompiledQuest, a, sat)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-tame-ni-wa', 'g-shika-nai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('repeats sit on nodes with no variants', () => {
    const q = quests[0] as CompiledQuest
    const where: Record<string, string[]> = {
      'g-tame-ni-wa': ['h_busy', 'close'],
      'g-shika-nai': ['h_sat', 'h_apart', 'close'],
    }
    const raw = parseQuestYaml(SRC)
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect((raw.nodes[id] as { variants?: unknown }).variants).toBeUndefined()
      }
    expect(textOf(q, 'h_busy')).toContain('休むためには')
    expect(textOf(q, 'h_sat')).toContain('行くしかなくて')
    expect(textOf(q, 'h_apart')).toContain('がまんするしかない')
  })

  it('the facts: 若葉台 on the 13th, back on the 16th, no meeting date fixed', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'h_wakaba')).toContain('十三日に若葉台で墓参り')
    expect(textOf(q, 'h_photo')).toContain('十六日の夜')
    expect(textOf(q, 'h_apart')).toContain('お盆のあと')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/十七日|十八日/)
  })

  it('slip: asking him to skip Saturday gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_sat').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_sat_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profile f-m; phone; unreviewed or ai-checked; authoring minimums; day250.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day250.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day250-haruto-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
