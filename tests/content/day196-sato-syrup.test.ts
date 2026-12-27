// Scripted playthrough of the real day196-sato-syrup quest (content/quests/day196/sato-syrup.yaml) with QuestRunner.
// Day 196, 夕方 at ３０６ (Sun 13 June; all profiles): the early taste of the 梅シロップ made on 5 June, with 蓮くん and
// 中島さん. Typed: the water for 五十ミリリットル of syrup at one to four (二百ミリリットル; シロップの四倍). Offering 蓮くん
// soda without asking 中島さん is the slip. Targets g-te-yaru, g-gari, g-dake-de on all-profile nodes with no variants.
// sato +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day196/sato-syrup.yaml', 'utf8')
const TARGETS = ['g-te-yaru', 'g-gari', 'g-dake-de']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 196,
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

const play = (q: CompiledQuest, a: 0 | 1, offer: 0 | 2 | 'slip', water: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'sato_door', 'ren_hi', 'nakajima_hi', 'jar', 'sato_early', 'sato_ladle', 'sato_dake', 'sato_ratio'])
  expect(nodeOf(r)).toBe('ratio_q')
  expect(r.submit('百五十ミリリットルです')).toEqual({ correct: false })
  expect(r.submit('五十ミリリットルです')).toEqual({ correct: false })
  expect(r.submit(water)).toEqual({ correct: true })
  walk(r, ['water', 'sato_soda'])
  expect(nodeOf(r)).toBe('c_offer')
  if (offer === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_offer_again')
    r.choose(a)
  } else r.choose(offer)
  walk(r, ['nakajima_kowagari', 'nakajima_teyaru', 'ren_drink', 'glass', 'sato_gari', 'sato_teyaru', 'sato_ask'])
  r.choose(a)
  walk(r, ['sato_own', 'nakajima_bye'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day196-sato-syrup playthrough', () => {
  it.each([
    [0, 0, '二百ミリリットルです'],
    [1, 2, '200ml'],
    [0, 'slip', 'シロップの四倍です'],
    [1, 'slip', '二百ミリです'],
  ] as const)('choices %s, offer %s, typed %s: targets taught, sato +1, no flags', (a, offer, water) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, offer, water)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-te-yaru': ['nakajima_teyaru', 'sato_teyaru'],
      'g-gari': ['nakajima_kowagari', 'sato_gari', 'sato_ask'],
      'g-dake-de': ['sato_dake', 'glass'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
  })

  it('蓮くん says お姉ちゃん to a female player and お兄ちゃん to a male one', () => {
    expect(textOf(fm, 'ren_hi')).toContain('お姉ちゃん')
    expect(textOf(ff, 'ren_hi')).toContain('お姉ちゃん')
    expect(textOf(mf, 'ren_hi')).toContain('お兄ちゃん')
    expect(textOf(mm, 'ren_hi')).toContain('お兄ちゃん')
  })

  it('slip: offering 蓮くん soda without asking his mother gets a note, then only the two fixes', () => {
    const opts = choiceOf(fm, 'c_offer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_offer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
