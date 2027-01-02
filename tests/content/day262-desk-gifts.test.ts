// Scripted playthrough of the real day262-desk-gifts quest (content/quests/day262/desk-gifts.yaml) with QuestRunner.
// Day 262, 昼 at the office (Wed 18 Aug; all profiles): everyone's souvenirs on the table; 鈴木さん back and reporting
// to 部長 (お休みをいただきまして); 中村さん's 静岡 tea (お急ぎですか); 鈴木さん's mail to 小林さん: お疲れ様です for a
// client is the slip; typed: the company's holiday ran to 十六日. Targets g-o-desu, g-mashite on all-profile nodes.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day262/desk-gifts.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 262,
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
const TARGETS = ['g-o-desu', 'g-mashite']

const play = (q: CompiledQuest, face: 0 | 1, open: 0 | 1 | 'slip', again: 0 | 1, typed: string, reply: string | null, line: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_table', 'suzuki_in', 'nakamura_call', 'suzuki_report', 'bucho_face'])
  expect(nodeOf(r)).toBe('c_face')
  r.choose(face)
  walk(r, ['nakamura_tea', 'bucho_tea', 'suzuki_mail'])
  expect(nodeOf(r)).toBe('c_open')
  if (open === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['suzuki_slip'])
    expect(nodeOf(r)).toBe('c_open_again')
    r.choose(again)
  } else r.choose(open)
  walk(r, ['suzuki_dates'])
  expect(nodeOf(r)).toBe('i_dates')
  expect(r.submit('十七日までです')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (reply) walk(r, [reply])
  walk(r, ['suzuki_line'])
  expect(nodeOf(r)).toBe('c_line')
  r.choose(line)
  walk(r, ['suzuki_send', 'takahashi_sweets', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day262-desk-gifts playthrough', () => {
  it.each([
    [0, 0, 0, '十六日までです', null, 0],
    [1, 1, 0, '十三日から十六日までです', 'suzuki_dates_ok', 1],
    [0, 'slip', 0, '月曜日までです', 'suzuki_monday', 1],
    [1, 'slip', 1, '十六日です', null, 0],
  ] as const)('face %s, open %s / %s, typed %s: both targets taught, no flags', (face, open, again, typed, reply, line) => {
    for (const q of all) {
      const r = play(q, face, open, again, typed, reply, line)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-o-desu': ['nakamura_call', 'nakamura_tea'],
      'g-mashite': ['suzuki_report', 'suzuki_line'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('who is in: the whole team of six; 鈴木さん is back and speaks', () => {
    const q = all[0]!
    const speakers = new Set(Object.values(q.nodes).map((n) => ('speaker' in n ? n.speaker : undefined)).filter(Boolean))
    for (const s of ['yamamoto', 'suzuki', 'nakamura', 'takahashi']) expect(speakers.has(s), s).toBe(true)
    expect(SRC).toContain('六人全員そろった')
  })

  it('slip: お疲れ様です for a client gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_open').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_open_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('typed: 十七日 and other days are rejected (the office opened on the 17th)', () => {
    for (const wrong of ['十七日まで', '十八日までです', '十五日までです', 'わかりません']) {
      const r = new QuestRunner(all[0]!, fresh())
      walk(r, ['open', 'n_table', 'suzuki_in', 'nakamura_call', 'suzuki_report', 'bucho_face'])
      r.choose(0)
      walk(r, ['nakamura_tea', 'bucho_tea', 'suzuki_mail'])
      r.choose(0)
      walk(r, ['suzuki_dates'])
      expect(r.submit(wrong), wrong).toEqual({ correct: false })
    }
  })
})
