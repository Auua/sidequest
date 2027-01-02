// Scripted playthrough of the real day274-phase3-plan quest (content/quests/day274/phase3-plan.yaml) with QuestRunner.
// Day 274, 昼 at the office (Mon 30 Aug; all profiles): the player and 高橋さん draft Thursday's agenda and a schedule
// worked back from 公開 一月中旬 (十月末 / 十二月 / 一月中旬). Writing a launch day into the draft is the slip. 部長 leaves
// for the 本社's 部長会議, asks the player to run the 夕会 in his place and to report tomorrow morning.
// Targets g-ba-ii, g-ni-kawatte.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day274/phase3-plan.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 274,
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
const TARGETS = ['g-ba-ii', 'g-ni-kawatte']

const play = (q: CompiledQuest, test: 0 | 1, line: 0 | 1 | 'slip', again: 0 | 1, answer: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'takahashi_start', 'n_line', 'takahashi_back'])
  expect(nodeOf(r)).toBe('c_test')
  r.choose(test)
  walk(r, ['takahashi_dec', 'n_ba', 'takahashi_ok'])
  expect(nodeOf(r)).toBe('c_line')
  if (line === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_takahashi'])
    expect(nodeOf(r)).toBe('c_line_again')
    r.choose(again)
  } else {
    r.choose(line)
  }
  walk(r, ['takahashi_yes', 'n_draft', 'takahashi_agenda', 'bucho_come', 'bucho_look', 'bucho_time', 'takahashi_free',
    'bucho_away', 'bucho_kawatte'])
  expect(nodeOf(r)).toBe('c_answer')
  r.choose(answer)
  walk(r, ['bucho_report', 'takahashi_help', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day274-phase3-plan playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 0, 1],
    [0, 'slip', 0, 1],
    [1, 'slip', 1, 0],
  ] as const)('test %s, line %s / %s, answer %s: both targets taught, no flags', (test, line, again, answer) => {
    for (const q of all) {
      const r = play(q, test, line, again, answer)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-ba-ii': ['n_ba', 'bucho_time', 'bucho_report'],
      'g-ni-kawatte': ['bucho_kawatte', 'close'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the rulings: the back-scheduled months, no launch day, 部長 away, the verbatim instruction', () => {
    expect(SRC).toContain('十月末　画面の設計を決める')
    expect(SRC).toContain('十二月　受付の方に、テストをしていただく')
    expect(SRC).toContain('一月中旬　公開')
    expect(SRC).toContain('十月末までに決めればいいんじゃないですか')
    expect(SRC).toContain('半年に一度の部長会議')
    expect(SRC).toContain('そのまま家に帰る')
    expect(SRC).toContain('何かあったら、明日の朝、報告してくれればいい')
    expect(SRC).toContain('私に代わって、{player}さんが進めてくれ')
    const draft = SRC.match(/^ {4}text: 【大川商事　ネット予約　スケジュール（案）】.*$/m)?.[0] ?? ''
    expect(draft).toContain('十月末')
    expect(draft).not.toMatch(/一月[一二三]?十?[一二三四五六七八九]?日|費用|電話/)
  })

  it('slip: writing a launch day gets a note, then only the two other lines', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_line').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_line_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
