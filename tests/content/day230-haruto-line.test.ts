// Scripted playthrough of the real day230-haruto-line quest (content/quests/day230/haruto-line.yaml). Day 230, 夜 at
// home (Sat 17 July; f-m only; phone): ハルト and the meeting for the 花火大会 on the 24th. She tells him about the 浴衣
// (reads hanabi_yukata: yes → he's glad she found one; no/unset → surprised and happy). Leaving the time all to him is
// the slip. Fixed: 六時半 at the station's 東口. Repeats g-kata and g-naa. partner +1. No flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day230/haruto-line.yaml', 'utf8')
let q: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 230,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags, relationships: {} },
})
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, time: 0 | 1 | 'slip', yukata?: 'yes' | 'no') => {
  const r = new QuestRunner(q, fresh(yukata ? { hanabi_yukata: yukata } : {}))
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  expect(nodeOf(r)).toBe('c_news')
  r.choose(a)
  walk(r, [yukata === 'yes' ? 'h_yukata_yes' : 'h_yukata_surprise'])
  r.choose(a)
  walk(r, ['h_kata', 'n_sato', 'h_time'])
  expect(nodeOf(r)).toBe('c_time')
  if (time === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_time_again')
    r.choose(a)
  } else r.choose(time)
  walk(r, ['h_fix', 'h_naa'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day230-haruto-line playthrough', () => {
  it.each([
    [0, 0, 'yes'],
    [1, 1, 'no'],
    [0, 'slip', undefined],
    [1, 'slip', 'yes'],
  ] as const)('choices %s, time %s, yukata %s: partner +1, repeats taught, no new flags', (a, time, yukata) => {
    const r = play(a, time, yukata)
    expect(r.state.flags).toEqual(yukata ? { hanabi_yukata: yukata } : {})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-kata', 'g-naa']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the meeting: 六時半 at the station\'s 東口, after 佐藤さん\'s 着付け at five', () => {
    expect(textOf('h_fix')).toContain('六時半')
    expect(textOf('h_fix')).toContain('東口')
    expect(textOf('n_sato')).toContain('五時')
    expect(textOf('close')).toContain('六時半　東口')
    for (const id of ['c_time', 'c_time_again'])
      for (const o of choiceOf(id).options.filter((o) => !o.etiquette)) expect(o.text.raw).toContain('六時半')
  })

  it('slip: leaving it all to him; c_time_again offers two times', () => {
    const opts = choiceOf('c_time').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ハルトが決めて')
    expect(choiceOf('c_time_again').options).toHaveLength(2)
  })

  it('f-m only, phone, unreviewed or ai-checked, authoring minimums; day230.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(q.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day230.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day230-haruto-line', location: 'home', time: '夜' })
  })
})
