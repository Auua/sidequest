// Scripted playthrough of the real day278-tanaka-line quest (content/quests/day278/tanaka-line.yaml). Day 278, 夜 at
// home (Fri 3 Sep; profiles f-f, m-f, m-m; phone): 田中先輩 in 横浜 on autumn (暑いのが苦手なくせに), the first phase-3
// meeting (phone booking stays: いちばんいい答えなんじゃないかな), her 十五夜 at a 日本庭園's 月見の会 with her new
// team — 意外です is the slip — and the player's balcony 十五夜 with 藤井さん. Reviews g-kuse-ni, g-no-dewa-nai-darou.
// tanaka +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day278/tanaka-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 278,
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
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, jugoya: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hi'])
  r.choose(a)
  walk(r, ['t_autumn', 't_meeting'])
  r.choose(a)
  walk(r, ['t_phone', 't_jugoya'])
  expect(nodeOf(r)).toBe('c_jugoya')
  if (jugoya === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_jugoya_again')
    r.choose(a)
  } else r.choose(jugoya)
  walk(r, ['t_ask'])
  r.choose(a)
  walk(r, ['t_fujii'])
  r.choose(a)
  walk(r, ['t_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day278-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, jugoya %s: tanaka +1, reviews taught, no flags', (a, j) => {
    for (const q of quests) {
      const r = play(q, a, j)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
      for (const g of ['g-kuse-ni', 'g-no-dewa-nai-darou']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('reviews sit on the same nodes, with the same text, in every profile', () => {
    const where: Record<string, string[]> = {
      'g-kuse-ni': ['t_autumn'],
      'g-no-dewa-nai-darou': ['t_phone', 't_fujii'],
    }
    const [ff] = quests as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of quests) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(ff, id))
        }
    expect(textOf(ff, 't_autumn')).toContain('苦手なくせに')
    expect(textOf(ff, 't_phone')).toContain('いい答えなんじゃないかな')
  })

  it('the facts: phone booking stays, no dates or money; 十五夜 the Wednesday after next; 藤井さん on her balcony', () => {
    const q = quests[0] as CompiledQuest
    for (const o of choiceOf(q, 'c_meeting').options) {
      expect(o.text.raw).toContain('電話')
      expect(o.text.raw).not.toMatch(/円|月末|中旬|十二月/)
    }
    expect(textOf(q, 't_jugoya')).toContain('再来週の水曜日、十五夜')
    expect(textOf(q, 't_jugoya')).toContain('日本庭園')
    expect(textOf(q, 'c_mine')).toContain('藤井さん')
    expect(textOf(q, 'close')).toContain('あと十二日')
  })

  it('slip: calling her plan unexpected gets a note, then two plain answers', () => {
    const q = quests[0] as CompiledQuest
    const opts = choiceOf(q, 'c_jugoya').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_jugoya_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles f-f, m-f, m-m; phone; unreviewed or ai-checked; authoring minimums; day278.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((quests[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day278.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day278-tanaka-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
