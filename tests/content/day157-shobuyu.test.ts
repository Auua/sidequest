// Scripted playthrough of the real day157-shobuyu quest (content/quests/day157/shobuyu.yaml) with QuestRunner.
// Day 157, 夜 at the 銭湯 (Wed 5 May, こどもの日, all profiles): the 菖蒲湯 promised on day 151; the 番台 on 厄よけ and
// しょうぶ／勝負; the regular (male variant in the men's bath) offers a leaf for the head; refusing flatly is the slip;
// 菖蒲 to take home. Review only, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day157/shobuyu.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 157,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mm = await compileFixture(SRC, 'm-m')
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
const choose = (r: QuestRunner, id: string, i: number) => {
  expect(nodeOf(r)).toBe(id)
  r.choose(i)
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, offer: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'noren', 'bandai_hi'])
  choose(r, 'c_pay', pick)
  walk(r, ['bandai_shobu', 'bandai_pun', 'enter', 'wash', 'regular', 'look', 'regular_offer'])
  let took: 0 | 1
  if (offer === 'slip') {
    choose(r, 'c_offer', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['offer_slip'])
    choose(r, 'c_offer_again', pick)
    took = pick
  } else {
    choose(r, 'c_offer', offer)
    took = offer
  }
  walk(r, [took === 0 ? 'try' : 'decline', 'warm', 'regular_ask'])
  choose(r, 'c_day', pick)
  walk(r, ['regular_reply', 'out', 'bandai_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day157-shobuyu playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('offer %s, picks %s: ends, no flags; the day points come back', (offer, pick) => {
    for (const q of [fm, mm]) {
      const r = play(q, offer, pick)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-ga-suru', 'g-zutsu']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the review points sit on lines with no variants; 厄よけ, 勝負 and the take-home 菖蒲', () => {
    const src = SRC.split('\n')
    for (const id of ['enter', 'warm', 'bandai_bye']) {
      const start = src.findIndex((l) => l === `  ${id}:`)
      const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
      expect(block.some((l) => l.includes('variants:')), id).toBe(false)
    }
    expect(lineOf(fm, 'open').text.raw).toContain('本日　菖蒲湯')
    expect(lineOf(fm, 'bandai_shobu').text.raw).toContain('厄よけ')
    expect(lineOf(fm, 'bandai_pun').text.raw).toContain('勝負')
    expect(lineOf(fm, 'out').text.raw).toContain('ご自由にお持ちください')
  })

  it('male players: the blue curtain and the older man', () => {
    expect(lineOf(fm, 'noren').text.raw).toContain('赤いのれん')
    expect(lineOf(mm, 'noren').text.raw).toContain('青いのれん')
    for (const id of ['regular', 'regular_offer', 'offer_slip', 'try', 'decline', 'regular_ask', 'regular_reply']) {
      expect(lineOf(fm, id).speaker, id).toBe('常連のおばあさん')
      expect(lineOf(mm, id).speaker, id).toBe('常連のおじいさん')
    }
    expect(lineOf(mm, 'look').text.raw).toContain('おじいさん')
  })

  it('slip: refusing the leaf flatly gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'c_offer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('信じていない')
    const again = choiceOf(fm, 'c_offer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('信じて')
  })

  it('meets the authoring minimums; the slot is the sento 夜 before the review', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day157.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day157-shobuyu', location: 'sento', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
