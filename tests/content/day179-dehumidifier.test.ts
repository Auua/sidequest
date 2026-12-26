// Scripted playthrough of the real day179-dehumidifier quest (content/quests/day179/dehumidifier.yaml) with
// QuestRunner. Day 179, 夕方 at the 駅前の家電量販店 (Thu 27 May; all profiles; away denki-store): she buys the
// compressor-type 除湿機 (white, ¥27,800) for delivery on Fri 28 May, 二十時〜二十一時 (typed). Calling across to a busy
// 店員 is the slip. Target g-ikutsu (and the review points g-hou-ga, g-douyatte-dono) on all-profile lines with no
// variants. Sets dehumidifier = true on every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day179/dehumidifier.yaml', 'utf8')
const TARGETS = ['g-ikutsu', 'g-hou-ga', 'g-douyatte-dono']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 179,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, call: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'shelf', 'busy'])
  expect(nodeOf(r)).toBe('c_call')
  if (call === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_call_again')
    r.choose(a)
  } else r.choose(call)
  walk(r, ['staff_hi', 'think', 'staff_three'])
  r.choose(a)
  walk(r, ['staff_type', 'staff_rooms'])
  r.choose(a)
  walk(r, ['staff_tank', 'staff_how'])
  r.choose(a)
  walk(r, ['staff_color', 'staff_deliver', 'slots'])
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('十八時から二十時でお願いします')).toEqual({ correct: false })
  expect(r.submit('午前中でお願いします')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['staff_done', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day179-dehumidifier playthrough', () => {
  it.each([
    [0, 0, '二十時から二十一時でお願いします'],
    [1, 1, '夜の八時から九時'],
    [0, 'slip', '明日の八時から九時でお願いします'],
    [1, 'slip', '一番遅い時間でお願いします'],
  ] as const)('choices %s, call %s, typed %s: targets taught, dehumidifier set', (a, call, typed) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, call, typed)
      expect(r.state.flags).toEqual({ dehumidifier: true })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-ikutsu': ['think', 'staff_rooms', 'staff_tank'],
      'g-hou-ga': ['staff_type'],
      'g-douyatte-dono': ['staff_how', 'staff_color'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: calling across to a busy assistant gets a note, then only the two ways to wait', () => {
    const opts = choiceOf(fm, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_call_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
