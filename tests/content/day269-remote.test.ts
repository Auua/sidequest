// Scripted playthrough of the real day269-remote quest (content/quests/day269/remote.yaml) with QuestRunner. Day 269,
// 昼 at home (Wed 25 August; all profiles): working from home on the 台風 day. The narration explains the order
// (電車が一本も動いていないのだ), 部長's mail (台風の間は、決して外に出ないこと), the review of 藤井さん's fix, 部長's
// one-to-one check-in (going out to the konbini is the slip), and the plain-style 日報 (すぐに聞ける空気なのだ).
// Targets g-no-da, g-kesshite-nai on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day269/remote.yaml', 'utf8')
const TARGETS = ['g-no-da', 'g-kesshite-nai']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 269,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_why', 'doc_mail', 'n_morning', 'fujii_chat', 'n_one', 'bucho_hi'])
  expect(nodeOf(r)).toBe('c_status')
  r.choose(a)
  walk(r, ['bucho_lunch'])
  expect(nodeOf(r)).toBe('c_lunch')
  if (slip) {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['lunch_slip'])
    expect(nodeOf(r)).toBe('c_lunch_again')
    r.choose(a)
  } else r.choose(a === 0 ? 0 : 2)
  walk(r, ['lunch_ok', 'bucho_fujii'])
  expect(nodeOf(r)).toBe('c_fujii')
  r.choose(a)
  walk(r, ['bucho_bye', 'n_nippo_rule', 'doc_nippo', 'n_sent', 'bucho_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day269-remote playthrough', () => {
  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choice %s, slip %s: both targets, no flags set', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on common nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const where: Record<string, string[]> = {
      'g-no-da': ['n_why', 'doc_nippo'],
      'g-kesshite-nai': ['doc_mail', 'lunch_slip'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'n_why')).toContain('動いていないのだ')
    expect(textOf(fm, 'doc_nippo')).toContain('空気なのだ')
    expect(textOf(fm, 'doc_mail')).toContain('決して外に出ないこと')
  })

  it('typhoon-day facts: 計画運休, work from home, back at the office tomorrow; no ハルト', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'open')).toContain('計画運休')
    expect(textOf(fm, 'n_why')).toContain('在宅勤務')
    expect(textOf(fm, 'doc_nippo')).toContain('明日は出社')
    expect(textOf(fm, 'fujii_chat')).toContain('一行に収まっている')
    for (const q of all) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
  })

  it('slip: going out to the konbini gets a note, then only the remaining options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_lunch').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.text.raw).toContain('コンビニ')
    expect(choiceOf(fm, 'c_lunch_again').options).toHaveLength(2)
    for (const o of choiceOf(fm, 'c_lunch_again').options) expect(o.text.raw).not.toContain('コンビニ')
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day269.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day269.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day269-remote', location: 'home', time: '昼' })
  })
})
