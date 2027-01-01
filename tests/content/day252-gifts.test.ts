// Scripted playthrough of the real day252-gifts quest (content/quests/day252/gifts.yaml) with QuestRunner. Day 252, 昼
// in 駅前の商店街 (Sun 8 August, 立秋; all profiles): a 手ぬぐい for 父 at the 手ぬぐい shop; the 会長さん suggests a 田んぼ
// pattern (flag papa_tenugui), typed: the price (千百円), asking for a discount is the slip. Targets g-kirenai,
// g-tara-dou on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day252/gifts.yaml', 'utf8')
let all: CompiledQuest[] = []
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 252,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  all = [
    await compileFixture(SRC, 'f-m'),
    await compileFixture(SRC, 'f-f'),
    await compileFixture(SRC, 'm-f'),
    await compileFixture(SRC, 'm-m'),
  ]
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'n_nothing', 'n_idea', 'n_shop', 'staff_hi', 'kaicho_in'])
  expect(nodeOf(r)).toBe('c_greet')
  r.choose(a)
  walk(r, ['kaicho_ask'])
  expect(nodeOf(r)).toBe('c_papa')
  r.choose(a)
  walk(r, ['kaicho_tara', 'staff_two', 'n_choose', 'kaicho_think'])
  expect(nodeOf(r)).toBe('c_pattern')
  r.choose(a)
  walk(r, [a === 0 ? 'pick_inaho' : 'pick_tonbo', 'n_tag'])
  expect(nodeOf(r)).toBe('q_price')
  expect(r.submit('千円です')).toEqual({ correct: false })
  expect(r.submit(a === 0 ? '千百円です' : '税込みで千百円です')).toEqual({ correct: true })
  walk(r, ['kaicho_price'])
  expect(nodeOf(r)).toBe('c_pay')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('pay_slip')
  }
  r.choose(a)
  walk(r, ['staff_wrap', 'staff_tip', 'kaicho_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day252-gifts playthrough', () => {
  it.each([
    [0, false],
    [1, true],
    [0, true],
    [1, false],
  ] as const)('choice %s, slip %s: both targets taught, papa_tenugui set', (a, slip) => {
    for (const q of all) {
      const r = play(q, a, slip)
      expect(r.state.flags).toEqual({ papa_tenugui: a === 0 ? 'inaho' : 'tonbo' })
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-kirenai')
      expect(r.state.taughtToday).toContain('grammar:g-tara-dou')
    }
  })

  it('targets sit on nodes every profile sees, with the same text', () => {
    const fm = all[0] as CompiledQuest
    const on: [string, string, string][] = [
      ['n_shop', 'g-kirenai', '数え切れないほど'],
      ['n_choose', 'g-kirenai', '選び切れない'],
      ['kaicho_tara', 'g-tara-dou', 'したらどうだい'],
      ['kaicho_think', 'g-tara-dou', 'てみたらどうだい'],
    ]
    for (const [id, g, words] of on) {
      expect(textOf(fm, id)).toContain(words)
      for (const q of all) {
        expect(teachIds(q, id)).toContain(`grammar:${g}`)
        expect(textOf(q, id)).toBe(textOf(fm, id))
      }
    }
  })

  it('the price on the tag is the typed answer', () => {
    const fm = all[0] as CompiledQuest
    expect(textOf(fm, 'n_tag')).toContain('千百円（税込）')
    expect(textOf(fm, 'kaicho_price')).toContain('千百円')
    for (const q of all) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'n_nothing', 'n_idea', 'n_shop', 'staff_hi', 'kaicho_in'])
      r.choose(0)
      walk(r, ['kaicho_ask'])
      r.choose(0)
      walk(r, ['kaicho_tara', 'staff_two', 'n_choose', 'kaicho_think'])
      r.choose(1)
      walk(r, ['pick_tonbo', 'n_tag'])
      expect(r.submit('百円')).toEqual({ correct: false })
      expect(r.submit('1100円')).toEqual({ correct: true })
    }
  })

  it('slip: asking for a discount gets a note, then only the two paying options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_pay').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('安くして')
    expect(choiceOf(fm, 'pay_slip').options.map((o) => o.next)).toEqual(['staff_wrap', 'staff_wrap'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day252.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day252.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day252-gifts', location: 'station', away: 'station-shops', time: '昼' })
  })
})
