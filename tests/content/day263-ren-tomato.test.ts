// Scripted playthrough of the real day263-ren-tomato quest (content/quests/day263/ren-tomato.yaml) with QuestRunner.
// Day 263, 夕方 outside ３０４ (Thu 19 Aug; all profiles): 蓮くん's second red ミニトマト is for the player (canon 239's
// promise); he looked at it every morning (見てばかりいた); declining it is the slip; the green ones and the rain
// (〜てもしょうがない). Targets g-te-bakari-iru, g-temo-shouganai on all-profile nodes. nakajima +1, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day263/ren-tomato.yaml', 'utf8')
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 263,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all(PROFILES.map((p) => compileFixture(SRC, p)))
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
const TARGETS = ['g-te-bakari-iru', 'g-temo-shouganai']

const play = (q: CompiledQuest, take: 0 | 1 | 'slip', again: 0 | 1, taste: 0 | 1, ren: 0 | 1, bye: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'ren_hi', 'nakajima_hi', 'n_cup', 'nakajima_every', 'ren_promise'])
  expect(nodeOf(r)).toBe('c_take')
  if (take === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ren_sad'])
    expect(nodeOf(r)).toBe('c_take_again')
    r.choose(again)
  } else r.choose(take)
  walk(r, ['ren_now', 'n_eat'])
  expect(nodeOf(r)).toBe('c_taste')
  r.choose(taste)
  walk(r, ['ren_green', 'nakajima_green', 'ren_rain', 'nakajima_rain'])
  expect(nodeOf(r)).toBe('c_ren')
  r.choose(ren)
  walk(r, ['nakajima_bye'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(bye)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day263-ren-tomato playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 0, 1, 1, 1],
    ['slip', 0, 1, 0, 1],
    ['slip', 1, 0, 1, 0],
  ] as const)('take %s / %s, taste %s, ren %s, bye %s: both targets taught, nakajima +1, no flags', (take, again, taste, ren, bye) => {
    for (const q of all) {
      const r = play(q, take, again, taste, ren, bye)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ nakajima: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes; only ren_hi has a variant', () => {
    const want: Record<string, string[]> = {
      'g-te-bakari-iru': ['nakajima_every'],
      'g-temo-shouganai': ['nakajima_green', 'nakajima_rain'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC.match(/variants:/g)).toHaveLength(1)
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('蓮くん calls a male player お兄ちゃん, a female player お姉ちゃん', () => {
    PROFILES.forEach((p, i) => {
      const n = all[i]!.nodes.ren_hi
      const s = JSON.stringify(n)
      if (p.startsWith('m')) expect(s, p).toContain('お兄ちゃん')
      else expect(s, p).toContain('お姉ちゃん')
    })
  })

  it('slip: declining the tomato gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_take').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_take_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
