// Scripted playthrough of the real day194-fujii-weather quest (content/quests/day194/fujii-weather.yaml) with QuestRunner.
// Day 194, 夜 at home (Fri 11 June; profiles f-f, m-f, m-m): 藤井さん with tomorrow's forecast, her sneakers and a
// can of 防水スプレー; spraying it in the shared corridor is the slip; they spray on the balcony. 八時四十分 at the
// entrance as planned. Repeats g-ka-question, g-ja-arimasen, g-sou-desuka on nodes these profiles all see. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day194/fujii-weather.yaml', 'utf8')
const REPEATS = ['g-ka-question', 'g-ja-arimasen', 'g-sou-desuka']
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 194,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['f_shoes', 'f_spray'])
  expect(nodeOf(r)).toBe('c_spray')
  if (slip) {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_spray_again')
    r.choose(a)
  } else r.choose(0)
  walk(r, ['label', 'f_balcony', 'spray', 'f_ask'])
  r.choose(a)
  walk(r, ['f_sou', 'f_meet', 'f_umb'])
  r.choose(a)
  walk(r, ['f_photo', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day194-fujii-weather playthrough', () => {
  it('is for f-f, m-f and m-m only', () => {
    expect(SRC).toMatch(/^profiles: \[f-f, m-f, m-m\]$/m)
  })

  it.each([
    [0, false],
    [1, false],
    [0, true],
    [1, true],
  ] as const)('choices %s, slip %s: repeats taught, no flags or relationships', (a, slip) => {
    for (const q of [ff, mf, mm]) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of REPEATS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the same text for female and male players (no gendered player lines)', () => {
    for (const id of Object.keys(ff.nodes)) expect(textOf(ff, id), id).toBe(textOf(mm, id))
  })

  it('slip: spraying in the corridor gets a note, then only the two ways on', () => {
    const opts = choiceOf(ff, 'c_spray').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(ff, 'c_spray_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
