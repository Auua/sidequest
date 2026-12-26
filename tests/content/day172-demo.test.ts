// Scripted playthrough of the real day172-demo quest (content/quests/day172/demo.yaml) with QuestRunner. Day 172, 昼 in
// the third-floor 会議室 (Thu 20 May; all profiles): the waiting-list demo for 森課長 and 松田さん: three test customers
// (typed: 三人), the same-day wait in real use (typed: 三十分; the demo runs on 一分), the hand-over to the second person,
// the red notice on reception's screen, the late button press. The slip: naming 藤井さん with さん and くださる in front
// of the client. Targets g-to-sureba, g-tsumari-to-iu-koto and g-ta-ue-de on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day172/demo.yaml', 'utf8')
const TARGETS = ['g-to-sureba', 'g-tsumari-to-iu-koto', 'g-ta-ue-de']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 172,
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

const play = (q: CompiledQuest, a: 0 | 1, test: 0 | 1 | 'slip', count: string, wait: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_cold'])
  expect(nodeOf(r)).toBe('c_fujii')
  r.choose(a)
  walk(r, ['arrive', 'mori_hi', 'bucho_open'])
  expect(nodeOf(r)).toBe('c_start')
  r.choose(a)
  walk(r, ['setup'])
  expect(nodeOf(r)).toBe('count_q')
  expect(r.submit('二人です')).toEqual({ correct: false })
  expect(r.submit('四人です')).toEqual({ correct: false })
  expect(r.submit(count)).toEqual({ correct: true })
  walk(r, ['matsuda_reg', 'cancel', 'mail'])
  expect(nodeOf(r)).toBe('wait_q')
  expect(r.submit('二時間です')).toEqual({ correct: false })
  expect(r.submit('一分です')).toEqual({ correct: false })
  expect(r.submit(wait)).toEqual({ correct: true })
  walk(r, ['next_mail', 'mori_sureba'])
  expect(nodeOf(r)).toBe('c_explain')
  r.choose(a)
  walk(r, ['red', 'mori_tsumari'])
  expect(nodeOf(r)).toBe('c_yes')
  r.choose(a)
  walk(r, ['matsuda_tsumari', 'mori_late', 'expired', 'mori_test'])
  expect(nodeOf(r)).toBe('c_test')
  if (test === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_test_again')
    r.choose(a)
  } else r.choose(test)
  walk(r, ['mori_ue', 'bucho_ue', 'seeoff', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day172-demo playthrough', () => {
  it.each([
    [0, 0, '三人です', '三十分です'],
    [1, 1, '三名です', '当日なので、三十分後です'],
    [0, 'slip', '松田様を入れて三名です', '30分です'],
    [1, 'slip', '今は三人です', '三十分後に次の方に送られます'],
  ] as const)('choices %s, test %s, typed %s / %s: all targets taught, no flags', (a, test, count, wait) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, test, count, wait)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants and no profile limit', () => {
    const where: Record<string, string[]> = {
      'g-to-sureba': ['mori_sureba', 'c_explain'],
      'g-tsumari-to-iu-koto': ['mori_tsumari', 'matsuda_tsumari'],
      'g-ta-ue-de': ['mori_ue', 'bucho_ue'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
    expect(SRC).not.toMatch(/^profiles:/m)
  })

  it('canon: 三十分 same day, 二時間 otherwise, red text on reception, phone number in the mail', () => {
    expect(SRC).toMatch(/当日三十分・それ以外は二時間/)
    expect(SRC).toMatch(/予約一覧】（画面のいちばん上に、赤い字で）/)
    expect(SRC).toMatch(/お電話でのお問い合わせ：ショールーム/)
  })

  it('slip: 藤井さん + くださる in front of the client gets a note, then only the two in-group forms', () => {
    const opts = choiceOf(fm, 'c_test').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_test_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
    expect(SRC).toMatch(/失礼いたしました。月曜日から三日間、藤井が全体のテストをいたしました。/)
  })
})
