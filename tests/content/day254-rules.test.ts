// Scripted playthrough of the real day254-rules quest (content/quests/day254/rules.yaml). Day 254, 昼 at the office
// (Tue 10 August; all profiles): 部長's 【お盆休みの約束】 on the whiteboard (メールを見ないこと／無理をせずに、しっかり
// 休むこと／帰ったら、一番に報告すること); 何も考えずに、家族とゆっくりすること; 藤井さん's past papers. Typing on while
// 部長 talks is the slip. Targets g-koto-meirei, g-zu-ni. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day254/rules.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 254,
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

const play = (q: CompiledQuest, a: 0 | 1, call: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'bucho_call'])
  expect(nodeOf(r)).toBe('c_call')
  if (call === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bucho_slip'])
    expect(nodeOf(r)).toBe('c_call_again')
    r.choose(a)
  } else r.choose(call)
  walk(r, ['gather', 'board', 'takahashi_one', 'bucho_one', 'nakamura_laugh', 'bucho_two', 'fujii_ask', 'bucho_study', 'suzuki_half'])
  expect(nodeOf(r)).toBe('c_three')
  r.choose(a)
  walk(r, ['bucho_three', 'bucho_back', 'suzuki_18', 'bucho_client', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day254-rules playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, call %s: both targets taught, no flags', (a, call) => {
    for (const q of quests) {
      const r = play(q, a, call)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-koto-meirei', 'g-zu-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-koto-meirei': ['board', 'bucho_two', 'bucho_study'],
      'g-zu-ni': ['board', 'bucho_two', 'bucho_study'],
    }
    const [fm] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'board')).toContain('休みの間は、会社のメールを見ないこと')
    expect(textOf(fm, 'board')).toContain('無理をせずに、しっかり休むこと')
    expect(textOf(fm, 'board')).toContain('帰ったら、一番に報告すること')
    expect(textOf(fm, 'bucho_two')).toContain('何も考えずに、家族とゆっくりすること')
    expect(textOf(fm, 'bucho_study')).toContain('無理をせずに、夜は、ちゃんと寝ること')
  })

  it('the facts: back on the 17th (鈴木さん the 18th), the answer at the end of August', () => {
    const q = quests[0] as CompiledQuest
    expect(textOf(q, 'open')).toContain('お盆の前の最後の日')
    expect(textOf(q, 'bucho_back')).toContain('十七日の朝')
    expect(textOf(q, 'bucho_back')).toContain('鈴木さんは、十八日')
    expect(textOf(q, 'bucho_client')).toContain('八月の終わり')
    expect(textOf(q, 'suzuki_half')).toContain('朝ごはんの前')
  })

  it('slip: typing on while 部長 talks gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_call_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day254.yaml slot first', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles ?? ['f-m', 'f-f', 'm-f', 'm-m']).toHaveLength(4)
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day254.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day254-rules', location: 'office', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
