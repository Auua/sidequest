// Scripted playthrough of the real day135-new-hire-lunch quest (content/quests/day135/new-hire-lunch.yaml) with QuestRunner.
// Day 135, 昼 at the ramen shop (Tue 13 Apr, all profiles): lunch with 藤井さん and 鈴木さん; pressing the spicy button for
// 藤井さん is the slip (冗談は別として); the typed order (any item; 辛味噌 → b_spicy); 藤井さん wants a bicycle. Target
// g-wa-betsu-to-shite and review g-yasui-nikui on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day135/new-hire-lunch.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 135,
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

const play = (q: CompiledQuest, help: 'shoyu' | 'explain' | 'slip', order: string, after: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'machine', 'fujii_machine'])
  expect(nodeOf(r)).toBe('help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['help_slip', 's_joke'])
    expect(nodeOf(r)).toBe('help_again')
    r.choose(1)
    walk(r, ['f_explain'])
  } else {
    r.choose(help === 'shoyu' ? 0 : 1)
    if (help === 'explain') walk(r, ['f_explain'])
  }
  walk(r, ['f_shoyu', 's_spicy'])
  expect(nodeOf(r)).toBe('order')
  expect(r.submit('ラーメンください')).toEqual({ correct: false })
  expect(r.submit(order)).toEqual({ correct: true })
  walk(r, [after, 'counter', 'f_taste', 'f_bike', 'f_far', 'plan_say', 'f_really', 'f_pay', 's_where', 'f_light'])
  expect(nodeOf(r)).toBe('promise')
  r.choose(help === 'slip' ? 1 : 0)
  walk(r, ['f_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day135-new-hire-lunch playthrough', () => {
  it.each([
    ['shoyu', '醤油ラーメンにします', 's_order'],
    ['explain', '私も味噌の大盛りにします', 's_order'],
    ['slip', '辛味噌ラーメンにします', 'b_spicy'],
    ['shoyu', 'つけ麺と餃子で', 's_order'],
  ] as const)('help %s, order %s → %s; targets taught, no flags', (help, order, after) => {
    for (const q of [fm, mm]) {
      const r = play(q, help, order, after)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-wa-betsu-to-shite', 'g-yasui-nikui']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: pressing the spicy button for her gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('辛味噌')
    const again = choiceOf(fm, 'help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('辛味噌')
  })

  it('targets on lines every profile sees; male variant in the promise', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 's_spicy').text.raw).toContain('辛いのは別として')
      expect(lineOf(q, 's_where').text.raw).toContain('どこで買うかは別として')
      expect(lineOf(q, 'f_light').text.raw).toContain('値段は別として')
    }
    expect(choiceOf(fm, 'promise').options[0]?.text.raw).toContain('私')
    expect(choiceOf(mm, 'promise').options[0]?.text.raw).toContain('僕')
  })
})
