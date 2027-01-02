// Scripted playthrough of the real day165-haruto-line quest (content/quests/day165/haruto-line.yaml). Day 165, 夜 at
// home (Thu 13 May; f-m only, phone): ハルト asks about 藤井さん's presentation; his week of 外回り and おばあちゃん's
// 梅干し; one-upping his tiredness is the slip; her week (the bug | the clean-up); the rain; his weekend. No target.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day165/haruto-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 165,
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

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, reply: 0 | 1 | 'slip', week: 0 | 1) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'h_ask'])
  r.choose(a)
  walk(r, ['h_new', 'h_week', 'h_ume'])
  expect(nodeOf(r)).toBe('c_reply')
  if (reply === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_reply_again')
    r.choose(a)
  } else r.choose(reply)
  walk(r, ['h_you'])
  expect(nodeOf(r)).toBe('c_week')
  r.choose(week)
  walk(r, [week === 0 ? 'h_bug' : 'h_river', 'h_rain', 'h_weekend'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day165-haruto-line playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('choices %s, reply %s, week %s: partner +1, no flags', (a, reply, week) => {
    const r = play(a, reply, week)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
  })

  it('slip: one-upping his week gets a note, then only the two kind replies', () => {
    const opts = choiceOf(quest, 'c_reply').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(quest, 'c_reply_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only, phone, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day165.yaml: haruto-line is the second slot, home 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day165.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day165-haruto-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
