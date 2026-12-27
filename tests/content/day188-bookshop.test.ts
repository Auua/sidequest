// Scripted playthrough of the real day188-bookshop quest (content/quests/day188/bookshop.yaml) with QuestRunner.
// Day 188, 夕方 at the 駅前の商店街 (Sat 5 June; all profiles; away station-shops): the new bookshop opposite the パン屋;
// a present for 陽太くん (typed: where the English books are, or the football books → staff_sports; typed: his age);
// photographing a page is the slip; the 月見町 guide (f-m: with ハルト). Repeats g-ichi and g-dore on all-profile
// nodes with no variants. Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day188/bookshop.yaml', 'utf8')
const TARGETS = ['g-ichi', 'g-dore']
let fm: CompiledQuest
let ff: CompiledQuest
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
  const t = n && 'text' in n ? n.text : undefined
  return t ? t.tokens.map((k) => k.surface).join('') : ''
}

const play = (q: CompiledQuest, where: string, pick: 0 | 1 | 'slip', age: string, a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'why', 'door', 'inside'])
  expect(nodeOf(r)).toBe('where_q')
  expect(r.submit('トイレはどこですか')).toEqual({ correct: false })
  expect(r.submit(where)).toEqual({ correct: true })
  walk(r, [where.includes('サッカー') || where.includes('スポーツ') ? 'staff_sports' : 'staff_where', 'upstairs', 'shelf'])
  expect(nodeOf(r)).toBe('c_pick')
  if (pick === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_pick_again')
    r.choose(a)
  } else r.choose(pick)
  walk(r, ['staff2_hi'])
  expect(nodeOf(r)).toBe('age_q')
  expect(r.submit('小学生です')).toEqual({ correct: false })
  expect(r.submit(age)).toEqual({ correct: true })
  walk(r, ['staff2_rec', 'staff2_book'])
  r.choose(a)
  walk(r, ['stairs', 'guide_think', 'till'])
  r.choose(a)
  walk(r, ['staff_wrap', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day188-bookshop playthrough', () => {
  it.each([
    ['英語の本はどこにありますか', 0, '中学一年生です', 0],
    ['洋書はどこですか', 1, '十二歳です', 1],
    ['サッカーの本はどこですか', 'slip', '中一です', 0],
    ['スポーツの本はありますか', 'slip', '十三歳です', 1],
  ] as const)('where %s, pick %s, age %s: targets taught, no flags', (where, pick, age, a) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, where, pick, age, a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes without variants', () => {
    const where: Record<string, string[]> = {
      'g-ichi': ['open', 'staff_where', 'staff_sports', 'staff2_book', 'stairs'],
      'g-dore': ['shelf', 'staff2_rec'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    // the only variant node is guide_think, which teaches nothing
    expect(SRC.match(/^ +variants:/gm)).toHaveLength(1)
    for (const q of [fm, ff, mm]) expect(teachIds(q, 'guide_think')).toEqual([])
  })

  it('the guide: f-m goes with ハルト; other profiles think of going again', () => {
    expect(textOf(fm, 'guide_think')).toContain('ハルト')
    for (const q of [ff, mm]) {
      expect(textOf(q, 'guide_think')).not.toContain('ハルト')
      expect(textOf(q, 'guide_think')).toContain('また行ってみようかな')
    }
  })

  it('slip: photographing a page gets a note, then only the two fine ways', () => {
    const opts = choiceOf(fm, 'c_pick').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_pick_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
