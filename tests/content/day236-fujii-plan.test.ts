// Scripted playthrough of the real day236-fujii-plan quest (content/quests/day236/fujii-plan.yaml) with QuestRunner.
// Day 236, 夜 at home (Fri 23 July; f-f, m-f, m-m): 藤井さん at the door of ３０５ with a 百円ショップ bag (行ってきました):
// three うちわ and a sheet for three; what else is needed (要る, 必要); her 美容院 at 五時, done about 六時, then 東口;
// 六時半 at 東口. Saying they'd go on without her if she's late is the slip. Repeats g-te-kimasu and g-hitsuyou-iru
// (their all-profile home is day236-notice).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day236/fujii-plan.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 236,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [await compileFixture(SRC, 'f-f'), await compileFixture(SRC, 'm-f'), await compileFixture(SRC, 'm-m')]
}, 60000)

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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, worry: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi', 'bag', 'f_sheet'])
  r.choose(a)
  walk(r, ['f_water', 'f_salon', 'f_worry'])
  expect(nodeOf(r)).toBe('c_worry')
  if (worry === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('c_worry_again')
    r.choose(a)
  } else r.choose(worry)
  walk(r, ['f_relief'])
  r.choose(a)
  walk(r, ['f_pay', 'f_bye'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day236-fujii-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, worry %s: repeats taught, no flags', (a, worry) => {
    for (const q of all) {
      const r = play(q, a, worry)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-hitsuyou-iru')
      expect(r.state.taughtToday).toContain('grammar:g-te-kimasu')
    }
  })

  it('the repeats and the facts: 行ってきました, 何が要りますか, 必要, 美容院 at 五時, 六時半 at 東口', () => {
    const [ff] = all as [CompiledQuest]
    expect(textOf(ff, 'f_hi')).toContain('百円ショップに行ってきました')
    expect(textOf(ff, 'f_sheet')).toContain('何が要りますか')
    expect(textOf(ff, 'f_water')).toContain('絶対必要')
    expect(textOf(ff, 'f_salon')).toContain('五時に駅前の美容院')
    expect(textOf(ff, 'f_salon')).toContain('六時ごろ')
    expect(textOf(ff, 'f_relief')).toContain('六時半に、東口')
    expect(textOf(ff, 'close')).toContain('買ってこよう')
    for (const q of all) for (const id of ['f_hi', 'f_sheet', 'f_water', 'close']) expect(textOf(q, id)).toBe(textOf(ff, id))
  })

  it('slip: going on without her gets a note, then two plain answers', () => {
    const q = all[0] as CompiledQuest
    const opts = choiceOf(q, 'c_worry').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_worry_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('others only, dialogue, unreviewed or ai-checked, authoring minimums; day236.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day236.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day236-fujii-plan', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
