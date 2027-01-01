// Scripted playthrough of the real day252-mama-call quest (content/quests/day252/mama-call.yaml) with QuestRunner. Day
// 252, 夜 at home (Sun 8 August, 立秋; all profiles): 母 five days before the trip. おばあちゃん can't wait (tomorrow's
// circle), the 宅配便 per takkyubin_slot, 日傘を持ってきたらどう？ (calling it "for old ladies" is the slip), something warm
// for the 新幹線. Targets g-kirenai, g-tara-dou on nodes every profile sees.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day252/mama-call.yaml', 'utf8')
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

type Slot = 'gozen' | 'yugata' | undefined
const play = (q: CompiledQuest, slot: Slot, a: 0 | 1, slip: boolean) => {
  const r = new QuestRunner(q, fresh(slot ? { takkyubin_slot: slot } : {}))
  walk(r, ['open', 'mama_hi', 'mama_wait'])
  expect(nodeOf(r)).toBe('c_wait')
  r.choose(a)
  walk(r, ['mama_parcel'])
  expect(nodeOf(r)).toBe('c_parcel')
  r.choose(a)
  walk(r, [slot === 'gozen' ? 'mama_gozen' : slot === 'yugata' ? 'mama_yugata' : 'mama_plain', 'mama_open', 'mama_higasa'])
  expect(nodeOf(r)).toBe('c_higasa')
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('higasa_slip')
  }
  r.choose(a)
  walk(r, ['higasa_ok', 'mama_jacket', 'mama_chichi'])
  expect(nodeOf(r)).toBe('c_secret')
  r.choose(a)
  walk(r, ['mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day252-mama-call playthrough', () => {
  it.each([
    ['gozen', 0, false],
    ['yugata', 1, true],
    [undefined, 0, true],
    [undefined, 1, false],
  ] as const)('takkyubin_slot %s, choice %s, slip %s: both targets taught, no flags set', (slot, a, slip) => {
    for (const q of all) {
      const r = play(q, slot, a, slip)
      expect(r.state.flags).toEqual(slot ? { takkyubin_slot: slot } : {})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-kirenai')
      expect(r.state.taughtToday).toContain('grammar:g-tara-dou')
    }
  })

  it('targets sit on nodes every profile sees; the male variant of mama_higasa keeps the target', () => {
    const [fm, ff, mf, mm] = all as [CompiledQuest, CompiledQuest, CompiledQuest, CompiledQuest]
    for (const q of all) {
      expect(teachIds(q, 'mama_wait')).toContain('grammar:g-kirenai')
      expect(teachIds(q, 'mama_higasa')).toContain('grammar:g-tara-dou')
      expect(teachIds(q, 'mama_jacket')).toContain('grammar:g-tara-dou')
      expect(textOf(q, 'mama_wait')).toContain('待ちきれない')
      expect(textOf(q, 'mama_higasa')).toContain('持ってきたらどう？')
      expect(textOf(q, 'mama_jacket')).toContain('持ってきたら？')
    }
    expect(textOf(ff, 'mama_higasa')).toBe(textOf(fm, 'mama_higasa'))
    expect(textOf(mf, 'mama_higasa')).toContain('男の人も')
    expect(textOf(mm, 'mama_higasa')).toBe(textOf(mf, 'mama_higasa'))
    expect(textOf(fm, 'mama_higasa')).not.toContain('男の人')
  })

  it('the 宅配便 arrives on the 12th on every path; five days to go', () => {
    const fm = all[0] as CompiledQuest
    for (const id of ['mama_gozen', 'mama_yugata', 'mama_plain']) expect(textOf(fm, id)).toContain('十二日')
    expect(textOf(fm, 'mama_wait')).toContain('あと五日')
    expect(textOf(fm, 'c_higasa')).toContain('十二時二十二分')
  })

  it('slip: calling a 日傘 "for old ladies" gets a note, then only the two good options', () => {
    const fm = all[0] as CompiledQuest
    const opts = choiceOf(fm, 'c_higasa').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('おばあちゃんみたい')
    expect(choiceOf(fm, 'higasa_slip').options.map((o) => o.next)).toEqual(['higasa_ok', 'higasa_ok'])
  })

  it('all profiles, unreviewed or ai-checked, authoring minimums; day252.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys((all[0] as CompiledQuest).nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day252.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day252-mama-call', location: 'home', time: '夜' })
  })
})
