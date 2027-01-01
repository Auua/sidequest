// Scripted playthrough of the real day249-sato-water quest (content/quests/day249/sato-water.yaml) with QuestRunner.
// Day 249, 夕方 on the balcony (Thu 5 Aug; all profiles): 佐藤さん's tomato and the player's pots wilt in the heat;
// water morning and evening, never at noon. Writing the tomato off is the slip. Targets g-ippou-da, g-sono-tame-ni on
// all-profile nodes. No flags; nothing about お盆.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day249/sato-water.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 249,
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
const TARGETS = ['g-ippou-da', 'g-sono-tame-ni']

const play = (q: CompiledQuest, greet: 0 | 1, tomato: 0 | 1 | 'slip', again: 0 | 1, me: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_mine', 'n_wilt', 'sato_hi', 'n_sato'])
  r.choose(greet)
  walk(r, ['sato_tomato'])
  expect(nodeOf(r)).toBe('c_tomato')
  if (tomato === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_dame'])
    expect(nodeOf(r)).toBe('c_tomato_again')
    r.choose(again)
  } else r.choose(tomato)
  walk(r, ['sato_water', 'sato_why', 'sato_morning'])
  r.choose(me)
  walk(r, [me === 0 ? 'sato_seven' : 'sato_early', 'sato_sudare', 'n_water', 'n_news', 'sato_after', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day249-sato-water playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [0, 'slip', 0, 1],
    [1, 'slip', 1, 0],
  ] as const)('greet %s, tomato %s / %s, me %s: the targets are taught, no flags', (greet, tomato, again, me) => {
    for (const q of all) {
      const r = play(q, greet, tomato, again, me)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ippou-da': ['sato_tomato', 'n_news'],
      'g-sono-tame-ni': ['sato_why', 'sato_morning'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('n_wilt is the verbatim Tatoeba sentence; nothing about お盆 (day 256)', () => {
    expect(SRC).toContain('source: tatoeba:187223')
    const body = SRC.slice(SRC.indexOf('nodes:'))
    expect(body).not.toContain('お盆')
  })

  it('slip: writing the tomato off gets a note, then only the two softer replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_tomato').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_tomato_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
