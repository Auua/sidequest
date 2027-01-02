// Scripted playthrough of the real day170-mould quest (content/quests/day170/mould.yaml) with QuestRunner. Day 170,
// 朝 at home and in the corridor (Tue 18 May; all profiles): black mould in the bathroom grout; 佐藤さん's tips by the
// rubbish (cold water, a towel, the 換気扇 until morning; a カビ取りスプレー early, window open, gloves, never mixed).
// Brushing off her advice ("I read that online") is the slip. Targets g-tsumori-wa-nai, g-te-shouganai and
// g-no-wa-kara-da on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day170/mould.yaml', 'utf8')
const TARGETS = ['g-tsumori-wa-nai', 'g-te-shouganai', 'g-no-wa-kara-da']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 170,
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

const play = (q: CompiledQuest, now: 0 | 1, react: 0 | 1 | 'slip', a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'look', 'humid'])
  expect(nodeOf(r)).toBe('c_now')
  r.choose(now)
  if (now === 0) walk(r, ['scrub'])
  walk(r, ['rubbish', 'sato_hi'])
  r.choose(a)
  walk(r, ['sato_why', 'sato_tip1'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['sato_tip2', 'sato_tsumori', 'sato_spray'])
  r.choose(a)
  walk(r, ['sato_shouganai', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day170-mould playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 1],
    [0, 'slip', 1],
    [1, 'slip', 0],
  ] as const)('now %s, react %s, choices %s: all targets taught, no flags', (now, react, a) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, now, react, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-tsumori-wa-nai': ['look', 'sato_tsumori'],
      'g-te-shouganai': ['humid', 'sato_shouganai'],
      'g-no-wa-kara-da': ['sato_why', 'close'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: brushing off her tip gets a note, then only the two thankful replies', () => {
    const opts = choiceOf(fm, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
