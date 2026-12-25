// Scripted playthrough of the real day165-tanaka-line quest (content/quests/day165/tanaka-line.yaml). Day 165, 夜 at
// home (Thu 13 May; profiles f-f, m-f, m-m; phone): 田中先輩 in 横浜 asks after 藤井さん's presentation, tells of her
// new office and warns about the server clock (世界標準時) — yesterday's bug; telling her she should have written it in
// the 手順書 is the slip; she asks for one line in the 手順書. No target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day165/tanaka-line.yaml', 'utf8')
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 165,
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

beforeAll(async () => {
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
  mm = await compileFixture(SRC, 'm-m')
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, bug: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hello'])
  r.choose(a)
  walk(r, ['t_own'])
  r.choose(a)
  walk(r, ['t_office', 't_system', 'think'])
  expect(nodeOf(r)).toBe('c_bug')
  if (bug === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_bug_again')
    r.choose(a)
  } else r.choose(bug)
  walk(r, ['t_found', 't_takahashi', 't_manual'])
  expect(nodeOf(r)).toBe('c_manual')
  r.choose(a)
  walk(r, ['t_rain', 't_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day165-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, bug %s: tanaka +1, no flags', (a, bug) => {
    for (const q of [ff, mf, mm]) {
      const r = play(q, a, bug)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
    }
  })

  it('slip: "you should have written it down" gets a note, then only the two thanks', () => {
    const opts = choiceOf(ff, 'c_bug').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(ff, 'c_bug_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles f-f, m-f, m-m, phone, no variants, authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(SRC).not.toMatch(/^ +variants:/m)
    const nodes = Object.values(ff.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day165.yaml: presentation, haruto-line, tanaka-line, then the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day165.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual([
      'day165-fujii-presentation',
      'day165-haruto-line',
      'day165-tanaka-line',
      'review',
    ])
    expect(day.slots[2]).toEqual({ quest: 'day165-tanaka-line', location: 'home', time: '夜' })
  })
})
