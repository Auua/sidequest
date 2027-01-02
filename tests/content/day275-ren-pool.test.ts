// Scripted playthrough of the real day275-ren-pool quest (content/quests/day275/ren-pool.yaml) with QuestRunner.
// Day 275, 夕方 outside ３０４ (Tue 31 Aug; all profiles): the 保育園's last プール遊び of the summer; 蓮くん's 日焼け,
// his pool drawing and the ピーマン he says he is 食べられないことはない; 中島さん thanks the player for the tomatoes.
// Asking 中島さん whether she didn't use sunscreen is the slip. Targets g-nai-koto-wa-nai, g-gatai.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day275/ren-pool.yaml', 'utf8')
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
const TARGETS = ['g-nai-koto-wa-nai', 'g-gatai']

const play = (q: CompiledQuest, tan: 0 | 1 | 'slip', again: 0 | 1, praise: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'ren_hi', 'nakajima_pool'])
  expect(nodeOf(r)).toBe('c_tan')
  if (tan === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_nakajima'])
    expect(nodeOf(r)).toBe('c_tan_again')
    r.choose(again)
  } else {
    r.choose(tan)
  }
  walk(r, ['ren_draw', 'n_drawing', 'ren_face', 'nakajima_face'])
  expect(nodeOf(r)).toBe('c_praise')
  r.choose(praise)
  walk(r, ['ren_lunch', 'nakajima_q', 'ren_nai', 'nakajima_laugh', 'nakajima_tomato', 'ren_tomato', 'nakajima_nai'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day275-ren-pool playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 0, 1, 1],
    ['slip', 0, 0, 1],
    ['slip', 1, 1, 0],
  ] as const)('tan %s / %s, praise %s, bye %s: both targets taught, nakajima +1, no flags', (tan, again, praise, bye) => {
    for (const q of all) {
      const r = play(q, tan, again, praise, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ nakajima: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes; only ren_hi has a variant', () => {
    const want: Record<string, string[]> = {
      'g-nai-koto-wa-nai': ['ren_nai', 'nakajima_nai'],
      'g-gatai': ['n_drawing'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC.match(/variants:/g)).toHaveLength(1)
    expect(SRC).toMatch(/^ {2}ren_hi:\n(?:(?! {2}\S).*\n)*? {4}variants:/m)
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the rulings: the last pool day, the drawing, the ピーマン line, the tomatoes', () => {
    expect(SRC).toContain('保育園のプール遊びが、おしまい')
    expect(SRC).toContain('プールの絵')
    expect(SRC).toContain('ピーマンはね、食べられないことは、ない')
    expect(SRC).toContain('トマトも、この夏は、本当にありがとうございました')
  })

  it('slip: the sunscreen question gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_tan').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_tan_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
