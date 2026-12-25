// Scripted playthrough of the real day145-ramen quest (content/quests/day145/ramen.yaml) with QuestRunner.
// Day 145, 夜 at the ramen shop (Fri 23 Apr, payday, all profiles): with 高橋さん and 藤井さん; accepting 藤井さん's
// first-pay treat is the slip; the typed order (any item; 辛味噌 → b_spicy); 藤井さん's bicycle and the plan for
// tomorrow (十一時, the entrance); a dinner for her parents. Target g-shi on all-profile lines on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day145/ramen.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 145,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (q: CompiledQuest, pay: 0 | 1 | 'slip', order: string, after: string, offer: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_shop', 'machine', 'f_pay'])
  expect(nodeOf(r)).toBe('pay')
  if (pay === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['pay_slip'])
    expect(nodeOf(r)).toBe('pay_again')
    r.choose(0)
  } else r.choose(pay)
  walk(r, ['t_feelings'])
  expect(nodeOf(r)).toBe('order')
  expect(r.submit('ラーメンください')).toEqual({ correct: false })
  expect(r.submit(order)).toEqual({ correct: true })
  walk(r, [after, 'counter', 'f_bike', 'p_shop', 'f_where'])
  expect(nodeOf(r)).toBe('offer')
  r.choose(offer)
  walk(r, ['f_meet', 't_parents', 'f_parents', 't_gyutan', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day145-ramen playthrough', () => {
  it.each([
    [0, '味噌ラーメンにします', 's_order', 0],
    [1, '醤油の大盛りと餃子で', 's_order', 1],
    ['slip', '辛味噌ラーメンにします', 'b_spicy', 0],
    ['slip', 'つけ麺', 's_order', 1],
  ] as const)('pay %s, order %s → %s; g-shi taught, no flags', (pay, order, after, offer) => {
    for (const q of [fm, mm]) {
      const r = play(q, pay, order, after, offer)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-shi')
    }
  })

  it('g-shi sits on lines every profile sees', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 't_shop').text.raw).toContain('安いし、量も多いし')
      expect(lineOf(q, 'f_bike').text.raw).toContain('買い物も楽だし、運動にもなるし')
      expect(lineOf(q, 'p_shop').text.raw).toContain('親切だし、中古もあるし')
      expect(lineOf(q, 't_gyutan').text.raw).toContain('喜ぶし')
    }
  })

  it('slip: accepting her treat gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'pay').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ごちそうさま')
    const again = choiceOf(fm, 'pay_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('ごちそうさま')
  })

  it('rejects answers off the machine; male players say 僕', () => {
    for (const a of ['はい', '塩ラーメンにします', '餃子だけ', '藤井さんのおごりで']) {
      const r = new QuestRunner(fm, fresh())
      walk(r, ['open', 't_shop', 'machine', 'f_pay'])
      r.choose(0)
      walk(r, ['t_feelings'])
      expect(r.submit(a), a).toEqual({ correct: false })
    }
    expect(choiceOf(fm, 'offer').options[1]?.text.raw).toContain('私')
    expect(choiceOf(mm, 'offer').options[1]?.text.raw).toContain('僕')
  })
})
