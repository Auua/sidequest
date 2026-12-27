// Scripted playthrough of the real day216-fujii quest (content/quests/day216/fujii.yaml) with QuestRunner. Day 216,
// 夜 at home (Sat 3 July; all profiles): 藤井さん's thank-you (マドレーヌ) now she is officially on the team; taking
// the credit is the slip; her mother cried with joy, her father said 「そうか。よかったな」 (g-futsuukei); next weekend
// (10–11 July) she goes home to 仙台 and leaves her ミニトマト and バジル by the player's door. fujii +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day216/fujii.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 216,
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, credit: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['f_thanks'])
  expect(nodeOf(r)).toBe('c_credit')
  if (credit === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['f_slip'])
    expect(nodeOf(r)).toBe('c_credit_again')
    r.choose(a)
  } else r.choose(credit)
  walk(r, ['f_glad', 'f_mother', 'f_father'])
  r.choose(a)
  walk(r, ['f_sendai', 'f_plants'])
  r.choose(a)
  walk(r, ['f_door', 'f_how', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day216-fujii playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, credit %s: fujii +1, g-futsuukei taught, no flags', (a, credit) => {
    for (const q of quests) {
      const r = play(q, a, credit)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-futsuukei')
    }
  })

  it('the plan for next weekend: 仙台 on the 10th and 11th, two pots by the door, no keys', () => {
    const q = quests[0]!
    expect(textOf(q, 'f_sendai')).toMatch(/十日[\s\S]*誕生日/)
    expect(textOf(q, 'f_sendai')).toContain('十日と十一日、仙台に帰る')
    expect(textOf(q, 'f_plants')).toMatch(/ミニトマトとバジル/)
    expect(textOf(q, 'f_door')).toContain('ドアの横に置いておきます')
    expect(textOf(q, 'f_door')).toContain('金曜日の夜')
    expect(textOf(q, 'f_bye')).toContain('日曜日の夜')
  })

  it('the slip: taking the credit; c_credit_again offers two replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_credit').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('おかげ')
    expect(choiceOf(q, 'c_credit_again').options).toHaveLength(2)
  })

  it('g-futsuukei sits on nodes with no variant; no variants at all', () => {
    expect(SRC.includes('variants:')).toBe(false)
    const raw = parseQuestYaml(SRC).nodes
    for (const id of ['f_mother', 'f_father']) {
      const n = raw[id]
      if (!n || !('hints' in n)) throw new Error(id)
      expect(n.teach?.grammar, id).toContain('g-futsuukei')
      for (const q of quests) {
        const c = q.nodes[id]
        expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain('grammar:g-futsuukei')
      }
    }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day216.yaml: the 藤井さん slot is home 夜, last before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day216.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day216-fujii', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
