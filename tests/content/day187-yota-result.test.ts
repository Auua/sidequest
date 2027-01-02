// Scripted playthrough of the real day187-yota-result quest (content/quests/day187/yota-result.yaml) with QuestRunner.
// Day 187, 夜 at home (Fri 4 June; all profiles): 陽太くん's video call with his first test results (英語 八十八点, the
// weather question; 数学 五十八点); dismay at the low mark is the slip. Day 187's targets repeated on all-profile
// nodes (the でしょ？ and じゃない lines have male variants that teach them too). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day187/yota-result.yaml', 'utf8')
const TARGETS = ['g-deshou-q', 'g-ja-nai-ka', 'g-nakanaka-zehi']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 187,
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (q: CompiledQuest, a: 0 | 1, math: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'yota_hi', 'wow', 'yota_weather'])
  r.choose(a)
  walk(r, ['kenta_said', 'yota_math'])
  expect(nodeOf(r)).toBe('c_math')
  if (math === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_math_again')
    r.choose(a)
  } else r.choose(math)
  walk(r, ['yota_next', 'kenta_yakiniku', 'yota_thanks'])
  r.choose(a)
  walk(r, ['kenta_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day187-yota-result playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, math %s: all targets taught, no flags', (a, math) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, math)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, base and male variants alike', () => {
    const where: Record<string, string[]> = {
      'g-deshou-q': ['yota_hi', 'kenta_said'],
      'g-ja-nai-ka': ['wow'],
      'g-nakanaka-zehi': ['yota_math'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids)
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(textOf(mf, 'wow')).toContain('じゃないか！')
    expect(textOf(fm, 'wow')).toContain('じゃない！')
  })

  it('陽太くん says ちゃん to a female player and くん to a male one', () => {
    for (const id of ['yota_hi', 'yota_thanks']) {
      expect(textOf(fm, id)).toContain('{player}ちゃん')
      expect(textOf(ff, id)).toContain('{player}ちゃん')
      expect(textOf(mf, id)).toContain('{player}くん')
      expect(textOf(mm, id)).toContain('{player}くん')
    }
  })

  it('slip: dismay at the maths mark gets a note, then only the two apologies', () => {
    const opts = choiceOf(fm, 'c_math').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_math_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
