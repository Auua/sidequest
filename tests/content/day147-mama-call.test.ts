// Scripted playthrough of the real day147-mama-call quest (content/quests/day147/mama-call.yaml).
// Day 147, 夜 at home (Sun 25 Apr; all profiles): 母's call about Sat 1 May (typed: what she was doing; the 十時十分
// arrival, the 七時 departure branches to mama_dep); lunch (「なんでもいいよ」 is the slip); おばあちゃん on the phone;
// 陽太くん's practice (f-m: the 客間 for ハルト). ～ている (g-te-iru) on lines every profile sees. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const fresh = (): StoryState => ({
  day: 147,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day147/mama-call.yaml', 'utf8')
const profiles: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ALL_PROFILES) profiles[p] = await compileFixture(SRC, p)
}, 120000)

describe('day147-mama-call playthrough', () => {
  it.each([
    [0, 'ドラマを見てた', '十時十分', false],
    [1, '何もしてない', '七時', true],
  ] as const)('pick %i, typed %s / %s; every profile; ～ている taught; no flags', (pick, now, time, dep) => {
    for (const p of ALL_PROFILES) {
      const r = new QuestRunner(profiles[p]!, fresh())
      walk(r, ['ring'])
      expect(nodeOf(r)).toBe('now_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(now)).toEqual({ correct: true })
      walk(r, ['mama_hi'])
      expect(nodeOf(r)).toBe('time_q')
      expect(r.submit('十一時')).toEqual({ correct: false })
      expect(r.submit(time)).toEqual({ correct: true })
      walk(r, dep ? ['mama_dep', 'mama_pick', 'mama_car'] : ['mama_pick', 'mama_car'])
      r.choose(pick)
      walk(r, ['mama_ok', 'mama_grandma', 'obaachan'])
      r.choose(pick)
      walk(r, ['mama_back'])
      r.choose(pick)
      walk(r, ['mama_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-te-iru')
    }
  })

  it('slip: 「なんでもいいよ」 gets a note, then only the two dishes', () => {
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      const opts = choiceOf(q, 'lunch').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toBe('なんでもいいよ。')
      const r = new QuestRunner({ ...q, start: 'lunch' }, fresh())
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['lunch_slip'])
      expect(nodeOf(r)).toBe('lunch_again')
      const again = choiceOf(q, 'lunch_again').options
      expect(again).toHaveLength(2)
      expect(again.every((o) => o.next === 'mama_ok' && !o.text.raw.includes('なんでもいい'))).toBe(true)
    }
  })

  it('～ている on every profile; ハルト only in f-m', () => {
    const targets: [string, RegExp][] = [
      ['ring', /ドラマを見ていたら/],
      ['mama_car', /ぴかぴかになってる/],
      ['mama_grandma', /って言ってるの/],
      ['mama_back', /(練習してる|準備もしてる)/],
      ['close', /もう終わっていた/],
    ]
    for (const p of ALL_PROFILES) {
      const q = profiles[p]!
      for (const [id, re] of targets) {
        const n = lineOf(q, id)
        expect(n.text.raw, `${p} ${id}`).toMatch(re)
        expect(n.teachIds, `${p} ${id}`).toContain('grammar:g-te-iru')
      }
      const partner = Object.values(q.nodes).some((n) => JSON.stringify(n).includes('ハルト'))
      expect(partner, p).toBe(p === 'f-m')
    }
    expect(lineOf(profiles['f-m']!, 'mama_back').text.raw).toContain('客間')
    expect(lineOf(profiles['f-f']!, 'mama_back').text.raw).toContain('陽太くん')
    expect(lineOf(profiles['f-m']!, 'mama_ok').text.raw).toContain('唐揚げ')
  })

  it('the times match canon day 138', () => {
    const q = profiles['m-m']!
    expect(lineOf(q, 'mama_pick').text.raw).toContain('十時十分')
    expect(lineOf(q, 'mama_bye').text.raw).toContain('七時の新幹線')
    const r = new QuestRunner({ ...q, start: 'time_q' }, fresh())
    expect(r.submit('10時10分に着く')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('mama_pick')
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    minimums(profiles['f-m']!)
    minimums(profiles['f-f']!)
  })

  it('day147.yaml: home 夜 after the temiyage, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day147.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day147-mama-call', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
