// Scripted playthrough of the real day121-haruto-birthday-plan quest (content/quests/day121/haruto-birthday-plan.yaml).
// Day 121, 夜 at home (Tue 30 Mar; f-m only): LINE with 中村さん about ハルト's birthday (Sun 11 Apr): the present (sets
// haruto_gift), てほしい review, ルーチェ booked for 十九時; leaving the booking to him is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day121/haruto-birthday-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 121,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const GIFT_NODES = ['n_knife', 'n_apron', 'n_box'] as const
const play = (gift: number, dinner: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open'])
  r.choose(0)
  walk(r, ['n_hi'])
  r.choose(1)
  walk(r, ['n_yappari', 'when', 'n_idea', 'cook', 'n_kitchen'])
  r.choose(gift)
  walk(r, [GIFT_NODES[gift] ?? '', 'wish', 'n_wish'])
  r.choose(dinner)
  if (dinner === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['n_slip'])
    r.choose(1)
  }
  walk(r, [...(dinner === 0 ? [] : ['n_advice', 'n_luce_pre']), 'n_luce', 'booked', 'n_secret'])
  r.choose(gift % 2)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day121-haruto-birthday-plan playthrough', () => {
  it.each([
    [0, 'knife'],
    [1, 'apron'],
    [2, 'bento_box'],
  ] as const)('gift %i sets haruto_gift = %s', (gift, value) => {
    const r = play(gift, gift === 1 ? 1 : 0)
    expect(r.state.flags).toEqual({ haruto_gift: value })
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-te-hoshii')
  })

  it('slip: letting him book gets a note, then only the two other ways', () => {
    expect(choiceOf('dinner').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('dinner')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('n_slip')
    r.advance()
    expect(nodeOf(r)).toBe('dinner_again')
    const again = choiceOf('dinner_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('予約してもらおう'))).toBe(false)
    for (const [i, next] of [[0, 'n_luce'], [1, 'n_advice']] as const) {
      const s = start('dinner_again')
      s.choose(i)
      expect(nodeOf(s)).toBe(next)
    }
    play(2, 2)
  })

  it('canon facts and the review line', () => {
    expect(lineOf('when').text.raw).toContain('四月十一日、日曜日')
    expect(lineOf('wish').text.raw).toContain('毎日使ってほしいんです')
    expect(lineOf('booked').text.raw).toContain('四月十一日（日曜日）十九時　二名様')
    expect(lineOf('booked').text.raw).toContain('ルーチェ')
    expect(lineOf('n_secret').text.raw).toContain('内緒にしておく')
    expect(lineOf('close').text.raw).toContain('駅前のデパート')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    expect(parseQuestYaml(SRC).presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
