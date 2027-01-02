// Scripted playthrough of the real day271-maruya quest (content/quests/day271/maruya.yaml) with QuestRunner.
// Day 271, 夜 at まるや (Fri 27 Aug; away izakaya; all profiles): the six celebrate the answer and 藤井さん's 七十一点;
// 高橋さん: 予報に反して clear; 鈴木さん eats 生姜焼き; calling the score ぎりぎり is the slip. Targets g-ni-hanshite, g-kekka.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day271/maruya.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 271,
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
const TARGETS = ['g-kekka', 'g-ni-hanshite']

const play = (q: CompiledQuest, drink: 0 | 1 | 2, score: 0 | 1 | 'slip', again: 0 | 1, last: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'staff_order', 'suzuki_oolong'])
  expect(nodeOf(r)).toBe('c_drink')
  r.choose(drink)
  walk(r, ['staff_ok', 'bucho_toast', 'takahashi_weather', 'suzuki_money', 'n_food', 'nakamura_suzuki', 'suzuki_eat',
    'bucho_fujii', 'fujii_score'])
  expect(nodeOf(r)).toBe('c_score')
  if (score === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fujii_slip'])
    expect(nodeOf(r)).toBe('c_score_again')
    r.choose(again)
  } else r.choose(score)
  walk(r, ['bucho_kekka', 'fujii_kekka', 'suzuki_turn', 'fujii_deadline', 'nakamura_sale', 'bucho_player'])
  expect(nodeOf(r)).toBe('c_bucho')
  r.choose(last)
  walk(r, ['n_bill', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day271-maruya playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [2, 'slip', 0, 0],
    [0, 'slip', 1, 1],
  ] as const)('drink %s, score %s / %s, last %s: both targets taught, no flags', (drink, score, again, last) => {
    for (const q of all) {
      const r = play(q, drink, score, again, last)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ni-hanshite': ['takahashi_weather', 'suzuki_money'],
      'g-kekka': ['bucho_kekka', 'fujii_kekka'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('who is in: six at まるや; 鈴木さん on ウーロン茶 and eating properly; the score is 七十一点', () => {
    const q = all[0]!
    const speakers = new Set(Object.values(q.nodes).map((n) => ('speaker' in n ? n.speaker : undefined)).filter(Boolean))
    for (const s of ['yamamoto', 'suzuki', 'nakamura', 'takahashi', 'fujii', 'izakaya-staff']) expect(speakers.has(s), s).toBe(true)
    expect(SRC).toContain('六人がそろった')
    expect(SRC).toContain('最初からウーロン茶')
    expect(SRC).toContain('生姜焼き')
    expect(SRC).toContain('七十一点')
  })

  it('slip: ぎりぎり first gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_score').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_score_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
