// Scripted playthrough of the real day140-haruto-nerves quest (content/quests/day140/haruto-nerves.yaml) with QuestRunner.
// Day 140, 夜 at home (Sun 18 Apr, f-m only): LINE with ハルト, nervous about meeting her parents at Golden Week; the
// 手土産 (手ぶらでいいよ is the slip; sets gw_temiyage), his stiff greeting (partner +1), the dates confirmed (1–3 May).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day140/haruto-nerves.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 140,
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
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

const play = (reply: number, gift: number, again: number, greet: number, confirm: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'h_ticket', 'h_nerves'])
  r.choose(reply)
  walk(r, ['h_mirror', 'h_gift'])
  r.choose(gift)
  if (gift === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['gift_slip'])
    expect(nodeOf(r)).toBe('gift_again')
    r.choose(again)
  }
  walk(r, ['h_gift_ok', 'h_greet'])
  r.choose(greet)
  walk(r, ['h_laugh', 'h_date'])
  r.choose(confirm)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day140-haruto-nerves playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0, 'sake'],
    [1, 1, 0, 1, 1, 'sweets'],
    [0, 2, 0, 1, 0, 'sake'],
    [1, 2, 1, 0, 1, 'sweets'],
  ] as const)('reply %i gift %i/%i greet %i confirm %i → gw_temiyage %s, partner +1', (reply, gift, again, greet, confirm, flag) => {
    const r = play(reply, gift, again, greet, confirm)
    expect(r.state.flags).toEqual({ gw_temiyage: flag })
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday.filter((t) => t.startsWith('grammar:'))).toEqual([])
  })

  it('slip: 手ぶらでいいよ gets a note and his February callback, then only the two others', () => {
    const opts = choiceOf('gift').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('手ぶら')
    expect(lineOf('gift_slip').text.raw).toContain('手ぶらで行っちゃいけない')
    const again = choiceOf('gift_again').options
    expect(again).toHaveLength(2)
    expect(again.every((o) => !o.etiquette)).toBe(true)
  })

  it('canon facts: side-by-side seats, he pays his own, 若葉台, the dates', () => {
    expect(lineOf('h_ticket').text.raw).toContain('隣の席')
    expect(lineOf('h_ticket').text.raw).toContain('切符代')
    expect(lineOf('h_mirror').text.raw).toContain('若葉台')
    expect(lineOf('h_date').text.raw).toContain('五月一日にいつもの改札')
    expect(lineOf('h_date').text.raw).toContain('三日に、一緒に帰ってくる')
    expect(lineOf('h_laugh').text.raw).toContain('いくら練習しても、緊張するのはみんな同じ')
  })

  it('f-m only, phone, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day140.yaml: cleaning 昼, haruto-nerves 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day140.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day140-cleaning', location: 'home', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day140-haruto-nerves', location: 'home', time: '夜' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
    expect(day.slots).toHaveLength(3)
  })
})
