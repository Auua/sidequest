// Scripted playthrough of the real day271-answer quest (content/quests/day271/answer.yaml) with QuestRunner.
// Day 271, 昼 at the office (Fri 27 Aug; all profiles): 大川商事's answer by mail and 松田さん's call to 部長: 検討の結果,
// approved; 公開 moves from 十二月 to 一月中旬; costs unchanged; first meeting Thu 2 Sep at the showroom; 予想に反して no
// money questions. Replying to 松田さん before 部長 has decided is the slip. Targets g-kekka, g-ni-hanshite.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day271/answer.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 271,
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
const TARGETS = ['g-kekka', 'g-ni-hanshite']

const play = (q: CompiledQuest, wait: 0 | 1 | 'slip', again: 0 | 1, reply: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_mail1', 'n_mail2', 'n_mail3', 'n_phone'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_takahashi'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(again)
    if (again === 1) walk(r, ['n_print'])
  } else {
    r.choose(wait)
    walk(r, [wait === 0 ? 'takahashi_peek' : 'n_print'])
  }
  walk(r, ['bucho_call', 'bucho_gather', 'bucho_news', 'nakamura_yay', 'bucho_change', 'takahashi_jan', 'bucho_money',
    'suzuki_money', 'nakamura_hanshite', 'bucho_why'])
  expect(nodeOf(r)).toBe('c_reply')
  r.choose(reply)
  walk(r, ['bucho_meeting', 'nakamura_maruya', 'bucho_ok', 'n_techo', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day271-answer playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 0, 1],
    ['slip', 0, 1],
    ['slip', 1, 0],
  ] as const)('wait %s / %s, reply %s: both targets taught, no flags', (wait, again, reply) => {
    for (const q of all) {
      const r = play(q, wait, again, reply)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the targets sit on all-profile nodes every path passes, with no variants', () => {
    const want: Record<string, string[]> = {
      'g-kekka': ['n_mail1', 'bucho_news', 'bucho_why', 'n_techo'],
      'g-ni-hanshite': ['nakamura_hanshite'],
    }
    for (const [g, ids] of Object.entries(want))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), id).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
    expect(SRC).toMatch(/^review: (unreviewed|ai-checked)$/m)
  })

  it('the answer keeps the rulings: 一月中旬, costs as estimated, Thu 2 Sep at the showroom', () => {
    expect(SRC).toContain('十二月から一月中旬に変更')
    expect(SRC).toContain('お見積もりのとおりで結構です')
    expect(SRC).toContain('九月二日（木）に、ショールームにて')
    expect(SRC).toContain('予想に反して、一回で通っちゃいましたね')
    expect(SRC).not.toMatch(/一月[一二三]?[十]?[一二三四五六七八九]?日/)
  })

  it('slip: replying before 部長 has decided gets a note, then only the two other replies', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_wait_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
