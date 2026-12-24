// Scripted playthrough of the real day108-junior-graduation quest (content/quests/day108/junior-graduation.yaml) with QuestRunner.
// Day 108, 夜 at home (Wed 17 Mar; all profiles; phone): the family group LINE — 陽太くん graduated from 小学校 today
// (健太さん's photo by the 校門 in his new junior high's blazer); asking what the uniform cost is the slip; 母's news (定期券,
// 健太さん cried); おばあちゃん's wish (ますように review).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day108/junior-graduation.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 108,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}

function play(q: CompiledQuest, reply: number, reply2: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['home', 'mama_photo', 'photo', 'obaachan_small', 'papa'])
  expect(nodeOf(r)).toBe('reply')
  r.choose(reply)
  if (reply === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
    r.choose(1)
  }
  walk(r, ['mama_train', 'mama_cry', 'memory', 'obaachan_wish'])
  expect(nodeOf(r)).toBe('reply2')
  r.choose(reply2)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day108-junior-graduation playthrough', () => {
  it('every path reaches the end and reviews ますように and らしい', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, 0, 0), play(q, 1, 1), play(q, 2, 0)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-masu-you-ni', 'grammar:g-rashii']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
      }
    }
  })

  it('slip: asking the price gets a note, then only the two remaining options', () => {
    const reply = node(fm, 'reply')
    if (reply.type !== 'choice') throw new Error('reply')
    expect(reply.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'reply_again')
    if (again.type !== 'choice') throw new Error('reply_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('いくら'))).toBe(false)
  })

  it('the canon facts are in the text', () => {
    expect(text(fm, 'mama_photo')).toContain('小学校の卒業式')
    expect(text(fm, 'photo')).toContain('校門の前')
    expect(text(fm, 'photo')).toContain('ブレザー')
    expect(text(fm, 'mama_train')).toContain('定期券')
    expect(text(fm, 'obaachan_wish')).toContain('できますように')
  })

  it('is a phone quest for all profiles and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day108.yaml: the LINE at 夜 after the report, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day108.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day108-junior-graduation', location: 'home', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
