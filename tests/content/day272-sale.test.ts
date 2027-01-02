// Scripted playthrough of the real day272-sale quest (content/quests/day272/sale.yaml) with QuestRunner.
// Day 272, 昼 in 駅前の商店街 (Sat 28 Aug; away station-shops; all profiles): the 夏の終わりセール (summer goods half
// price); 浴衣なんて、来年の夏まで着ない; the 手ぬぐい shop already in autumn patterns (もう秋のような気がする); the 会長さん
// asks after 父's 手ぬぐい (reads papa_tenugui); 売れ残り is the slip; typed: half of 千百円 = 五百五十円.
// Targets g-you-na-ki-ga-suru, g-nanka-nante.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day272/sale.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 272,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const TARGETS = ['g-you-na-ki-ga-suru', 'g-nanka-nante']
const PAPA: Record<string, string> = { inaho: 'papa_inaho', tonbo: 'papa_tonbo', none: 'papa_plain' }

const play = (q: CompiledQuest, papa: 'inaho' | 'tonbo' | 'none', pick: 0 | 1 | 'slip', again: 0 | 1, typed: string, two: boolean) => {
  const flags: Record<string, string> = papa === 'none' ? {} : { papa_tenugui: papa }
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'n_banner', 'n_stalls', 'n_yukata', 'n_shop', 'kaicho_in', PAPA[papa]!, 'kaicho_glad', 'kaicho_nanka',
    'n_autumn', 'staff_autumn', 'n_box'])
  expect(nodeOf(r)).toBe('c_pick')
  if (pick === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['staff_slip'])
    expect(nodeOf(r)).toBe('c_pick_again')
    r.choose(again)
  } else r.choose(pick)
  walk(r, ['n_tag'])
  expect(nodeOf(r)).toBe('q_half')
  expect(r.submit('五百円')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (two) walk(r, ['kaicho_two'])
  walk(r, ['kaicho_price', 'kaicho_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return { r, flags }
}

describe('day272-sale playthrough', () => {
  it.each([
    ['inaho', 0, 0, '五百五十円です', false],
    ['tonbo', 1, 0, '五百五十円', false],
    ['none', 'slip', 0, '二枚で千百円です', true],
    ['inaho', 'slip', 1, '半額で五百五十円です', false],
  ] as const)('papa %s, pick %s / %s, typed %s: both targets taught, flags untouched', (papa, pick, again, typed, two) => {
    for (const q of all) {
      const { r, flags } = play(q, papa, pick, again, typed, two)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-you-na-ki-ga-suru': ['n_autumn', 'staff_autumn'],
      'g-nanka-nante': ['n_yukata', 'kaicho_nanka'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the sale keeps the rulings and canon: summer goods half price, the tag 千百円, the 会長さん', () => {
    expect(SRC).toContain('夏物　半額')
    expect(SRC).toContain('浴衣、うちわ、日傘、サンダル')
    expect(SRC).toContain('一枚　千百円（税込）')
    const speakers = new Set(Object.values(all[0]!.nodes).map((n) => ('speaker' in n ? n.speaker : undefined)).filter(Boolean))
    for (const s of ['会長さん', '店の人']) expect(speakers.has(s), s).toBe(true)
  })

  it('slip: 売れ残り gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_pick_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: other amounts are rejected', () => {
    for (const wrong of ['千百円', '五百円です', '六百円', '五百五十', 'わかりません', '半額です']) {
      const r = new QuestRunner(all[0]!, fresh())
      walk(r, ['open', 'n_banner', 'n_stalls', 'n_yukata', 'n_shop', 'kaicho_in', 'papa_plain', 'kaicho_glad',
        'kaicho_nanka', 'n_autumn', 'staff_autumn', 'n_box'])
      r.choose(0)
      walk(r, ['n_tag'])
      expect(r.submit(wrong), wrong).toEqual({ correct: false })
    }
  })
})
