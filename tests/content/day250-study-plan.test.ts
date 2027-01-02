// Scripted playthrough of the real day250-study-plan quest (content/quests/day250/study-plan.yaml). Day 250, 夕方 at
// the office (Fri 6 August; all profiles): 鈴木さん's August past-paper plan for 藤井さん after her first 六十点; the
// pass mark 七十点 (合格するためには); お盆 in 仙台 — 合格するためには、毎週やるしかない; やるしかないですね. A gloomy
// forecast about sixty points is the slip. Targets g-tame-ni-wa, g-shika-nai. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day250/study-plan.yaml', 'utf8')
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
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, score: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'suzuki_ask', 'fujii_score'])
  expect(nodeOf(r)).toBe('c_score')
  if (score === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_score_again')
    r.choose(a)
  } else r.choose(score)
  walk(r, ['suzuki_start', 'suzuki_need', 'plan', 'fujii_sendai', 'suzuki_must', 'fujii_resolve'])
  r.choose(a)
  walk(r, ['suzuki_morning', 'fujii_take'])
  r.choose(a)
  walk(r, ['fujii_close', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day250-study-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, score %s: both targets taught, no flags', (a, score) => {
    for (const q of quests) {
      const r = play(q, a, score)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-tame-ni-wa', 'g-shika-nai']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-tame-ni-wa': ['suzuki_need', 'suzuki_must'],
      'g-shika-nai': ['suzuki_must', 'fujii_resolve'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'suzuki_need')).toContain('合格するためには')
    expect(textOf(fm, 'suzuki_must')).toContain('合格するためには、毎週やるしかない')
    expect(textOf(fm, 'fujii_resolve')).toContain('やるしかない')
  })

  it('the facts: 六十点, 七十点 to pass, weekend halves, 仙台 from the 12th, the exam named only 試験', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'fujii_score')).toContain('六十点')
    expect(textOf(q, 'suzuki_need')).toContain('七十点')
    expect(textOf(q, 'plan')).toContain('土曜日に前半、日曜日に後半')
    expect(textOf(q, 'plan')).toContain('十四日・十五日：三回目（仙台で）')
    expect(textOf(q, 'fujii_sendai')).toContain('十二日から仙台')
    expect(textOf(q, 'fujii_take')).toContain('仙台に持っていきます')
    for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toMatch(/基本情報|クラウド/)
  })

  it('slip: a gloomy forecast gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_score').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_score_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day250.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day250.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day250-study-plan', location: 'office', time: '夕方' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
