// Scripted playthrough of the real day277-showroom quest (content/quests/day277/showroom.yaml) with QuestRunner.
// Day 277, 昼 at 大川商事's showroom (Thu 2 Sep; all profiles): the first phase-3 meeting at 二時; 森課長 for five minutes;
// 十月末 / 十二月 / 一月中旬; the phone stays; the 電話番号 large on the first screen; next Thu 16 Sep; 「高橋さんが…
// くださいます」 to the client is the slip. Targets g-no-dewa-nai-darou, g-kuse-ni.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day277/showroom.yaml', 'utf8')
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
const TARGETS = ['g-no-dewa-nai-darou', 'g-kuse-ni']

const play = (q: CompiledQuest, test: 0 | 1 | 'slip', again: 0 | 1, phone: 0 | 1, idea: 0 | 1, next: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'matsuda_open', 'mori_greet', 'mori_leave', 'n_mori_out', 'matsuda_sched', 'takahashi_sched', 'sched',
    'inoue_test'])
  expect(nodeOf(r)).toBe('c_test')
  pickOrSlip(r, test, ['n_slip'], 'c_test_again', again)
  walk(r, ['inoue_ok', 'inoue_kuse', 'inoue_phone'])
  r.choose(phone)
  walk(r, ['inoue_relief'])
  r.choose(idea)
  walk(r, ['matsuda_dewanai', 'inoue_dewanai', 'takahashi_draft', 'matsuda_next'])
  r.choose(next)
  walk(r, ['n_leave', 'takahashi_kuse', 'takahashi_idea', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day277-showroom playthrough', () => {
  it.each([
    [0, 0, 0, 0, 0],
    [1, 0, 1, 1, 1],
    ['slip', 0, 1, 0, 1],
    ['slip', 1, 0, 1, 0],
  ] as const)('test %s / %s, phone %s, idea %s, next %s: both targets taught, no flags', (test, again, phone, idea, next) => {
    for (const q of all) {
      const r = play(q, test, again, phone, idea, next)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-no-dewa-nai-darou': ['matsuda_dewanai', 'inoue_dewanai', 'close'],
      'g-kuse-ni': ['inoue_kuse', 'takahashi_kuse'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('keeps the ruling: 二時, the dates, the phone stays, the number on the first screen, next Thu 16 Sep, no costs', () => {
    expect(SRC).toContain('二時からの打ち合わせだ')
    expect(SRC).toContain('私は五分ほどで失礼いたします')
    expect(SRC).toContain('【スケジュール（案）】十月末　画面のデザインを決める／十二月　受付の皆さんとテスト／一月中旬　公開')
    expect(SRC).toContain('お電話での予約は、これからも残していただけないでしょうか')
    expect(SRC).toContain('予約ページの最初の画面に、お電話番号を大きく出してはいかがでしょうか')
    expect(SRC).toContain('二週間後の九月十六日、木曜日')
    expect(SRC).toContain('定休日')
    expect(BODY).not.toMatch(/費用|万円|見積/)
    expect(BODY).not.toMatch(/一月[一二三]?十?[一二三四五六七八九]?日/)
  })

  it('slip: 高橋さん + くださる in front of the client gets a note, then only the two other replies', () => {
    slipShape(all[0]!, 'c_test', 'c_test_again')
    expect(choiceOf(all[0]!, 'c_test').options[2]?.text.raw).toContain('高橋さんが')
    for (const o of choiceOf(all[0]!, 'c_test_again').options) expect(o.text.raw).not.toContain('高橋さん')
  })
})
