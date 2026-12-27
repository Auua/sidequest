// Scripted playthrough of the real day188-ume-syrup quest (content/quests/day188/ume-syrup.yaml) with QuestRunner.
// Day 188, 朝 at ３０６ (Sat 5 June; all profiles): 梅シロップ with 佐藤さん and 蓮くん (中島さん drops him off and
// collects him at 十二時); the farm leaflet (によって); typed: the sugar (一キロ) and when it's ready (十日ぐらい; 六月の
// 半ば／十五日ごろ branch). Stepping up without straightening the shoes is the slip. Targets g-niyotte, g-ga-s2,
// g-ni-wo-yaru on all-profile nodes with no variants. sato +1; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day188/ume-syrup.yaml', 'utf8')
const TARGETS = ['g-niyotte', 'g-ga-s2', 'g-ni-wo-yaru']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 188,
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

const play = (q: CompiledQuest, a: 0 | 1, shoes: 0 | 1 | 'slip', sugar: string, days: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'corridor', 'ren_hi'])
  r.choose(a)
  walk(r, ['sato_door'])
  expect(nodeOf(r)).toBe('c_shoes')
  if (shoes === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_shoes_again')
    r.choose(a)
  } else r.choose(shoes)
  walk(r, ['leaflet1', 'leaflet2', 'ren_e', 'sato_e', 'sato_heta', 'ren_heta', 'sato_sugar'])
  expect(nodeOf(r)).toBe('sugar_q')
  expect(r.submit('二キロです')).toEqual({ correct: false })
  expect(r.submit(sugar)).toEqual({ correct: true })
  walk(r, ['sato_layer', 'layer', 'sato_ga', 'sato_mizu', 'ren_mizu', 'balcony', 'noon', 'nakajima_back'])
  expect(nodeOf(r)).toBe('days_q')
  expect(r.submit('一週間ぐらいです')).toEqual({ correct: false })
  expect(r.submit(days)).toEqual({ correct: true })
  walk(r, ['nakajima_thanks'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day188-ume-syrup playthrough', () => {
  it.each([
    [0, 0, '一キロです', '十日ぐらいです'],
    [1, 1, '1キロ', '十日ぐらいかかります'],
    [0, 'slip', '一キロ入りです', '六月の半ばです'],
    [1, 'slip', '一キロ持ってきました', '十五日ごろです'],
  ] as const)('choices %s, shoes %s, typed %s / %s: targets taught, sato +1, no flags', (a, shoes, sugar, days) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, shoes, sugar, days)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-niyotte': ['leaflet1', 'leaflet2'],
      'g-ga-s2': ['leaflet1', 'sato_ga', 'nakajima_thanks'],
      'g-ni-wo-yaru': ['sato_mizu', 'ren_mizu', 'balcony'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
  })

  it('蓮くん and 佐藤さん say お姉ちゃん to a female player and お兄ちゃん to a male one', () => {
    for (const id of ['ren_hi', 'slip_reply']) {
      expect(textOf(fm, id)).toContain('お姉ちゃん')
      expect(textOf(ff, id)).toContain('お姉ちゃん')
      expect(textOf(mf, id)).toContain('お兄ちゃん')
      expect(textOf(mm, id)).toContain('お兄ちゃん')
    }
  })

  it('the days question branches the other correct answer to the same next node', () => {
    const n = fm.nodes.days_q
    if (n?.type !== 'input') throw new Error('days_q is not an input')
    expect(n.branches).toHaveLength(1)
    expect(n.branches?.[0]?.next).toBe(n.next)
  })

  it('slip: stepping up without the shoes gets a note, then only the two fixes', () => {
    const opts = choiceOf(fm, 'c_shoes').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_shoes_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
