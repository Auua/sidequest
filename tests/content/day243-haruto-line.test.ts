// Scripted playthrough of the real day243-haruto-line quest (content/quests/day243/haruto-line.yaml). Day 243, 夜 at
// home (Fri 30 July; profile f-m; phone): ハルト after a quiet week; 林さん's last day (よね) and his おかげだろ; お盆:
// her 十三日 morning 新幹線 (よね); he stays in town, his family's 墓参り at 若葉台 on the 13th. Asking him to move it
// is the slip. His father and the 梅酒 (おかげで). Repeats g-yo-ne and g-okage-de. partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day243/haruto-line.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 243,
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, wakaba: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_week'])
  r.choose(a)
  walk(r, ['h_lin'])
  r.choose(a)
  walk(r, ['h_okage', 'h_obon'])
  r.choose(a)
  walk(r, ['h_wakaba'])
  expect(nodeOf(r)).toBe('c_wakaba')
  if (wakaba === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_wakaba_again')
    r.choose(a)
  } else r.choose(wakaba)
  walk(r, ['h_umeshu'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day243-haruto-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, wakaba %s: partner +1, repeats taught, no flags', (a, wakaba) => {
    const r = play(a, wakaba)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-yo-ne', 'g-okage-de']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('repeats sit on ハルト lines', () => {
    expect(teachIds('h_lin')).toContain('grammar:g-yo-ne')
    expect(teachIds('h_obon')).toContain('grammar:g-yo-ne')
    expect(teachIds('h_okage')).toContain('grammar:g-okage-de')
    expect(teachIds('h_umeshu')).toContain('grammar:g-okage-de')
    expect(textOf('h_lin')).toContain('最後の日だったよね')
    expect(textOf('h_obon')).toContain('新幹線だよね')
    expect(textOf('h_okage')).toContain('おかげだろ')
    expect(textOf('h_umeshu')).toContain('おかげで')
  })

  it('お盆: she leaves on the 13th; he stays in town, 墓参り at 若葉台', () => {
    expect(textOf('h_obon')).toContain('十三日')
    expect(textOf('h_wakaba')).toContain('こっちにいる')
    expect(textOf('h_wakaba')).toContain('若葉台')
    expect(textOf('h_wakaba')).toContain('墓参り')
    expect(textOf('c_obon')).toContain('十二時二十二分着')
  })

  it('slip: moving his family 墓参り gets a note, then two plain answers', () => {
    const opts = choiceOf('c_wakaba').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf('c_wakaba_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only, unreviewed or ai-checked, authoring minimums; day243.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day243.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day243-haruto-line', location: 'home', time: '夜' })
  })
})
