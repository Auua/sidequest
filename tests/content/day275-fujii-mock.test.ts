// Scripted playthrough of the real day275-fujii-mock quest (content/quests/day275/fujii-mock.yaml) with QuestRunner.
// Day 275, 昼 the lunch break in the 休憩室 (Tue 31 Aug; all profiles): 藤井さん's past paper 5 is 七十四点; 鈴木さん's
// 単語カード helped with the network questions. Joking that it may be a fluke again is the slip. The exam is Sat 16 Oct.
// Targets g-gatai, g-nai-koto-wa-nai.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day275/fujii-mock.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 275,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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
const TARGETS = ['g-gatai', 'g-nai-koto-wa-nai']

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', again: 0 | 1, cheer: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_lunch', 'fujii_show', 'n_sheet', 'fujii_gatai'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_fujii'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(again)
  } else {
    r.choose(react)
  }
  walk(r, ['suzuki_network', 'fujii_cards', 'suzuki_shy', 'fujii_nai', 'suzuki_plan'])
  expect(nodeOf(r)).toBe('c_cheer')
  r.choose(cheer)
  walk(r, ['fujii_date', 'n_file', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day275-fujii-mock playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('react %s / %s, cheer %s: both targets taught, fujii +1, no flags', (react, again, cheer) => {
    for (const q of all) {
      const r = play(q, react, again, cheer)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ fujii: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-gatai': ['fujii_gatai', 'close'],
      'g-nai-koto-wa-nai': ['fujii_nai'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the rulings: 七十四点, the score line, the exam on 16 October', () => {
    expect(SRC).toContain('七十四点なんて、自分でも信じがたいです')
    expect(SRC).toContain('合格できないことはない')
    expect(SRC).toContain('六十点から始まって、六十六、七十一')
    expect(SRC).toContain('十月十六日まで')
    expect(SRC).toContain('ネットワークの問題')
    expect(SRC).toContain('単語カードのおかげです')
  })

  it('slip: the fluke joke gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
