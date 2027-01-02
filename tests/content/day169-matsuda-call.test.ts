// Scripted playthrough of the real day169-matsuda-call quest (content/quests/day169/matsuda-call.yaml) with
// QuestRunner. Day 169, 昼 at the office (Mon 17 May; all profiles): 松田さん phones with 森課長's request (the count of
// people waiting per slot on reception's 予約一覧); the player promises an answer by 四時 (typed; an earlier time
// branches), the team settles on after the demo, she calls back and mails. もしもし on the company line is the slip.
// Targets g-kanousei and g-tame-genin (repeated from day169-umbrella) on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day169/matsuda-call.yaml', 'utf8')
const TARGETS = ['g-kanousei', 'g-tame-genin']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 169,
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

const play = (q: CompiledQuest, answer: 0 | 1 | 'slip', a: 0 | 1, typed: string, early: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open'])
  expect(nodeOf(r)).toBe('c_answer')
  if (answer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('c_answer_again')
    r.choose(a)
  } else r.choose(answer)
  walk(r, ['matsuda_hi'])
  r.choose(a)
  walk(r, ['req1', 'req2', 'think'])
  r.choose(a)
  walk(r, ['matsuda_when'])
  expect(nodeOf(r)).toBe('time_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('五時までにご連絡します')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  if (early) walk(r, ['matsuda_early'])
  walk(r, ['matsuda_bye', 'hangup', 'takahashi', 'fujii', 'takahashi2'])
  r.choose(a)
  walk(r, ['bucho', 'callback', 'matsuda_cb', 'mail', 'fujii_end'])
  r.choose(a)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day169-matsuda-call playthrough', () => {
  it.each([
    [0, 0, '四時までにご連絡いたします', false],
    [1, 1, '承知しました。四時までにお電話します', false],
    ['slip', 0, '四時までですね', false],
    ['slip', 1, '三時までにご連絡いたします', true],
  ] as const)('answer %s, choices %s, typed %s: both targets taught, no flags', (answer, a, typed, early) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, answer, a, typed, early)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = { 'g-kanousei': ['takahashi2'], 'g-tame-genin': ['mail'] }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: もしもし on the company line gets a note, then only the two company greetings', () => {
    const opts = choiceOf(fm, 'c_answer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_answer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
