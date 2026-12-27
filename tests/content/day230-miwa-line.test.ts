// Scripted playthrough of the real day230-miwa-line quest (content/quests/day230/miwa-line.yaml). Day 230, 夜 at home
// (Sat 17 July; profiles f-f, m-f, m-m; phone): 美和さん, dressed by her mother at five too, asks to join the 花火 with
// the player and 藤井さん. 「別にいいですよ」 is the slip. 藤井さん comes from a 駅前の美容院, so they meet at 六時半 at
// the station's 東口. Repeats g-kata and g-naa. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day230/miwa-line.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 230,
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

const play = (q: CompiledQuest, a: 0 | 1, join: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'm_hi', 'm_ask'])
  expect(nodeOf(r)).toBe('c_join')
  if (join === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['m_slip'])
    expect(nodeOf(r)).toBe('c_join_again')
    r.choose(a)
  } else r.choose(join)
  walk(r, ['m_glad', 'm_kata'])
  r.choose(a)
  walk(r, ['n_fujii'])
  r.choose(a)
  walk(r, ['m_ok', 'm_naa'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day230-miwa-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, join %s: repeats taught, no flags', (a, join) => {
    for (const q of all) {
      const r = play(q, a, join)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-kata', 'g-naa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the meeting: 六時半 at the station\'s 東口 with 藤井さん; dressed at 佐藤さん\'s at five', () => {
    for (const q of all) {
      expect(textOf(q, 'm_ok')).toContain('六時半')
      expect(textOf(q, 'm_ok')).toContain('東口')
      expect(textOf(q, 'm_glad')).toContain('五時')
      expect(textOf(q, 'close')).toContain('六時半に、駅の東口で')
      for (const o of choiceOf(q, 'c_time').options) expect(o.text.raw).toContain('六時半')
    }
  })

  it('slip: 「別にいいですよ」 gets a note, then two welcoming answers', () => {
    const q = all[0] as CompiledQuest
    const opts = choiceOf(q, 'c_join').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toBe('別にいいですよ。')
    expect(choiceOf(q, 'c_join_again').options).toHaveLength(2)
  })

  it('others only, phone, unreviewed or ai-checked, authoring minimums; day230.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day230.yaml', 'utf8'))
    expect(day.slots[3]).toEqual({ quest: 'day230-miwa-line', location: 'home', time: '夜' })
    expect(day.slots[4]).toMatchObject({ review: true })
  })
})
