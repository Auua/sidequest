// Scripted playthrough of the real day279-sato-tsukimi quest (content/quests/day279/sato-tsukimi.yaml) with
// QuestRunner. Day 279, 昼 on the balcony (Sat 4 Sep; all profiles): 佐藤さん over the 仕切り on the 十五夜 — her late
// husband's すすき in a vase by the window (稲の穂の代わり); 秋は、ちゃんと来ているとみえる; she will cut some on the
// 土手 on the morning of Tue 14 and hand the player a few stems that evening. Declining for want of a vase is the
// slip. f-m watches with ハルト; others from the balcony with お団子 for 佐藤さん and 藤井さん. Reviews g-to-mieru,
// g-nai-koto-wa-nai, g-ba-ii. sato +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day279/sato-tsukimi.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 279,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all(PROFILES.map((p) => compileFixture(SRC, p)))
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, offer: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_hi'])
  r.choose(a)
  walk(r, ['sato_jugoya', 'sato_dote'])
  r.choose(a)
  walk(r, ['sato_why', 'sato_season', 'sato_offer'])
  expect(nodeOf(r)).toBe('c_offer')
  if (offer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_sato'])
    expect(nodeOf(r)).toBe('c_offer_again')
    r.choose(a)
  } else r.choose(offer)
  walk(r, ['sato_glad'])
  r.choose(a)
  walk(r, ['sato_walk', 'sato_ask'])
  r.choose(a)
  walk(r, ['sato_reply', 'sato_hand'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day279-sato-tsukimi playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, offer %s: sato +1, reviews taught, no flags', (a, o) => {
    for (const q of all) {
      const r = play(q, a, o)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-to-mieru', 'g-nai-koto-wa-nai', 'g-ba-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('reviews sit on nodes with the same text in every profile', () => {
    const where: Record<string, string[]> = {
      'g-to-mieru': ['sato_season'],
      'g-nai-koto-wa-nai': ['sato_walk'],
      'g-ba-ii': ['slip_sato', 'sato_hand'],
    }
    const [fm] = all as [CompiledQuest]
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of all) {
          expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
          expect(textOf(q, id)).toBe(textOf(fm, id))
        }
    expect(textOf(fm, 'sato_season')).toContain('来ているとみえる')
    expect(textOf(fm, 'sato_walk')).toContain('歩けないことはない')
  })

  it("the facts: the husband's すすき, 稲の穂の代わり, cut on the morning of the 14th, handed over that evening", () => {
    const q = all[0] as CompiledQuest
    expect(textOf(q, 'sato_jugoya')).toContain('すすきを花瓶に入れて')
    expect(textOf(q, 'sato_jugoya')).toContain('再来週の水曜日')
    expect(textOf(q, 'sato_why')).toContain('稲の穂の代わり')
    expect(textOf(q, 'sato_walk')).toContain('十四日の火曜日の朝')
    expect(textOf(q, 'sato_hand')).toContain('十四日の夕方')
  })

  it('profiles: f-m watches with ハルト; the others share お団子 with 佐藤さん and 藤井さん', () => {
    const [fm, ...others] = all as [CompiledQuest, ...CompiledQuest[]]
    for (const o of choiceOf(fm, 'c_who').options) expect(o.text.raw).toContain('ハルト')
    expect(textOf(fm, 'sato_reply')).toContain('大事な人')
    for (const q of others) {
      for (const o of choiceOf(q, 'c_who').options) {
        expect(o.text.raw).not.toContain('ハルト')
        expect(o.text.raw).toContain('佐藤さん')
      }
      expect(textOf(q, 'sato_reply')).toContain('仕切りのこっちとそっちで')
    }
    for (const q of others) for (const id of Object.keys(q.nodes)) expect(textOf(q, id)).not.toContain('ハルト')
  })

  it('slip: declining for want of a vase gets a note, then two plain answers', () => {
    for (const q of all) {
      const opts = choiceOf(q, 'c_offer').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.etiquette).toBeDefined()
      const again = choiceOf(q, 'c_offer_again').options
      expect(again).toHaveLength(2)
      for (const o of again) expect(o.etiquette).toBeUndefined()
    }
  })

  it('all profiles; unreviewed or ai-checked; authoring minimums; day279.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day279.yaml', 'utf8'))
    expect(day.slots).toContainEqual({ quest: 'day279-sato-tsukimi', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
