// Scripted playthrough of the real day226-shinkansen-book quest (content/quests/day226/shinkansen-book.yaml) with QuestRunner.
// Day 226, 朝 (Tue 13 July; all profiles): the お盆 新幹線 booked on the app right after the 朝会: Fri 13 Aug 九時十二分発,
// ７号車 十二番Ｃ (aisle), back Mon 16 Aug 十五時二十分発. Snapping at 鈴木さん is the slip. Typed: the seats left (三つ)
// and the train (九時十二分; 九時台 branch). Targets g-ima-nanji, g-ikutsu and g-wa-betsu-to-shite. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day226/shinkansen-book.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 226,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

const TARGETS = ['grammar:g-ima-nanji', 'grammar:g-ikutsu', 'grammar:g-wa-betsu-to-shite']
const PROFILES = ['f-m', 'f-f', 'm-f', 'm-m'] as const

beforeAll(async () => {
  for (const p of PROFILES) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, ask: 0 | 1 | 'slip', time: string, a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_end', 'n_time', 'fujii_time'])
  expect(nodeOf(r)).toBe('c_suzuki')
  if (ask === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['suzuki_slip'])
    expect(nodeOf(r)).toBe('c_suzuki_again')
    r.choose(a)
  } else r.choose(ask)
  walk(r, ['suzuki_ok', 'n_app', 'screen1', 'n_seatmap', 'n_betsu', 'n_ikutsu', 'screen2'])
  expect(nodeOf(r)).toBe('q_left')
  expect(r.submit('二つです')).toEqual({ correct: false })
  expect(r.submit('三つです')).toEqual({ correct: true })
  walk(r, ['fujii_hurry', 'n_press', 'confirm', 'n_relief'])
  expect(nodeOf(r)).toBe('q_time')
  expect(r.submit('十時十二分です')).toEqual({ correct: false })
  expect(r.submit(time)).toEqual({ correct: true })
  if (time.includes('台')) walk(r, ['takahashi_dai'])
  walk(r, ['takahashi_reply'])
  r.choose(a)
  walk(r, ['takahashi_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day226-shinkansen-book playthrough', () => {
  it.each([
    [0, '九時十二分です', 0],
    [1, '九時台です', 1],
    ['slip', '九時十二分発です', 0],
    ['slip', '九時台です', 1],
  ] as const)('ask %s, time %s, choices %s: all targets taught; no flags', (ask, time, a) => {
    for (const q of quests) {
      const r = play(q, ask, time, a)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const t of TARGETS) expect(r.state.taughtToday).toContain(t)
    }
  })

  it('the booking (controller ruling): after the 朝会; 九時十二分発 → 十二時二十二分着, ７号車 十二番Ｃ aisle; back 16 Aug 十五時二十分発', () => {
    const q = quests[0]!
    expect(textOf(q, 'fujii_time')).toContain('十時十六分')
    const c = textOf(q, 'confirm')
    for (const s of ['八月十三日（金）九時十二分発', '十二時二十二分着', '七号車　十二番Ｃ（通路側）', '八月十六日（月曜日）十五時二十分発']) expect(c).toContain(s)
    expect(textOf(q, 'n_seatmap')).toContain('窓側')
    expect(textOf(q, 'open')).toContain('朝会の間は見ない')
  })

  it('typed: three seats with or without a counter; other numbers miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_left' }, fresh())
    for (const ok of ['三つ', '三席です', 'あと三つです', '三つだけです', '三つしかありません', '三つ残っています']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('fujii_hurry')
    }
    for (const bad of ['二つです', '四つです', '十二番です', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('typed: the 九時十二分 goes on; 九時台 takes the short branch; other times miss', () => {
    const at = () => new QuestRunner({ ...quests[0]!, start: 'q_time' }, fresh())
    for (const ok of ['九時十二分', '九時十二分発です', '十三日の九時十二分です', '九時十二分の新幹線にしました']) {
      const r = at()
      expect(r.submit(ok), ok).toEqual({ correct: true })
      expect(nodeOf(r), ok).toBe('takahashi_reply')
    }
    const r = at()
    expect(r.submit('九時台です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('takahashi_dai')
    for (const bad of ['九時です', '十時です', '十五時二十分です', 'はい']) expect(at().submit(bad), bad).toEqual({ correct: false })
  })

  it('the slip: snapping at 鈴木さん; c_suzuki_again offers only apologies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_suzuki').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('無理')
    const again = choiceOf(q, 'c_suzuki_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).toContain('ごめんなさい')
  })

  it('targets sit on nodes with no variant', () => {
    const raw = parseQuestYaml(SRC).nodes
    const where: Record<string, string[]> = {
      'g-ima-nanji': ['n_time', 'fujii_time'],
      'g-ikutsu': ['n_ikutsu', 'q_left'],
      'g-wa-betsu-to-shite': ['n_betsu'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        const n = raw[id]
        if (!n || !('hints' in n)) throw new Error(id)
        expect(n.variants, id).toBeUndefined()
        expect(n.teach?.grammar, id).toContain(g)
        for (const q of quests) {
          const c = q.nodes[id]
          expect(c && 'teachIds' in c ? c.teachIds : [], id).toContain(`grammar:${g}`)
        }
      }
  })

  it('is for all profiles, unreviewed or ai-checked, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...PROFILES])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day226.yaml: the booking slot is the first, at the office at 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day226.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day226-shinkansen-book', location: 'office', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
