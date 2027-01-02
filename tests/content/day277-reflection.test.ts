// Scripted playthrough of the real day277-reflection quest (content/quests/day277/reflection.yaml) with QuestRunner.
// Day 277, 夕方 at the office (Thu 2 Sep; all profiles): reporting the showroom meeting to 部長 (the time-order report is
// the slip: 結論から), 高橋さん's 関西人のくせに、今日はずっと標準語でしたわ, the 議事録 and the 日報. Targets g-kuse-ni,
// g-no-dewa-nai-darou.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day277/reflection.yaml', 'utf8')
/** The quest without its header comments. */
const BODY = SRC.split('\n').filter((l) => !l.startsWith('#')).join('\n')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 277,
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
/** Picks `pick`; a 'slip' picks the etiquette option, checks the feedback and the slip line(s), then picks `again`. */
const pickOrSlip = (r: QuestRunner, pick: 0 | 1 | 'slip', slipNodes: string[], againId: string, again: 0 | 1) => {
  if (pick === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, slipNodes)
    expect(nodeOf(r)).toBe(againId)
    r.choose(again)
  } else r.choose(pick)
}
const slipShape = (q: CompiledQuest, first: string, again: string) => {
  const opts = choiceOf(q, first).options
  expect(opts).toHaveLength(3)
  expect(opts.filter((o) => o.etiquette).length).toBe(1)
  expect(opts[2]?.etiquette).toBeDefined()
  const a = choiceOf(q, again).options
  expect(a).toHaveLength(2)
  for (const o of a) expect(o.etiquette).toBeUndefined()
}
const TARGETS = ['g-kuse-ni', 'g-no-dewa-nai-darou']

const play = (q: CompiledQuest, report: 0 | 1 | 'slip', again: 0 | 1, credit: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('c_report')
  pickOrSlip(r, report, ['bucho_slip'], 'c_report_again', again)
  walk(r, ['bucho_sched', 'bucho_phone', 'bucho_idea'])
  r.choose(credit)
  walk(r, ['bucho_good', 'takahashi_kuse', 'bucho_kuse', 'suzuki_manual', 'bucho_gijiroku', 'n_write', 'gijiroku', 'nippo',
    'n_show', 'bucho_ok', 'n_send', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day277-reflection playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('report %s / %s, credit %s: both targets taught, no flags', (report, again, credit) => {
    for (const q of all) {
      const r = play(q, report, again, credit)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-kuse-ni': ['takahashi_kuse', 'bucho_kuse'],
      'g-no-dewa-nai-darou': ['suzuki_manual', 'nippo', 'close'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the ruling: the plan line, the 議事録 dates, no costs agreed', () => {
    expect(SRC).toContain('関西人のくせに、今日はずっと標準語でしたわ')
    expect(SRC).toContain('十月末　画面のデザイン決定／十二月　受付の皆様とテスト／一月中旬　公開')
    expect(SRC).toContain('お電話での予約は、今までどおり残す')
    expect(SRC).toContain('次回：九月十六日（木）')
    expect(SRC).toContain('費用の話は、今日は出なかったんだな')
    expect(BODY).not.toMatch(/万円|見積/)
  })

  it('slip: a time-order report gets a note, then only the two conclusion-first reports', () => {
    slipShape(all[0]!, 'c_report', 'c_report_again')
    expect(choiceOf(all[0]!, 'c_report').options[2]?.text.raw).toContain('二時少し前に着いて')
  })
})
