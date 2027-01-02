// Scripted playthrough of the real day78-rumour quest (content/quests/day78/rumour.yaml) with QuestRunner.
// Day 78, 昼 in the office 休憩室 (Mon 15 Feb, all profiles): transfer rumours (らしい), 田中先輩's んだって？ and her
// laughing it off, そうです review in a typed answer, then 中村さん's tax line that sends her home to gather receipts.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day78/rumour.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 78,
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())

describe('day78-rumour playthrough', () => {
  for (const [name, get] of [['f-m', () => fm], ['m-m', () => mm]] as const) {
    it(`${name}: the rumour, そうです, the tax line`, () => {
      const r = new QuestRunner(get(), fresh())
      walk(r, ['open', 'nakamura_rumour', 'suzuki_ask', 'nakamura_explain', 'suzuki_worry'])
      r.choose(1)
      walk(r, ['nakamura_who', 'tanaka_in', 'tanaka_ask'])
      expect(r.submit('異動です')).toEqual({ correct: false })
      expect(r.submit('金曜日に人事異動が発表されるそうです')).toEqual({ correct: true })
      walk(r, ['tanaka_laugh', 'suzuki_relief', 'nakamura_tax', 'tanaka_receipts'])
      r.choose(1)
      walk(r, ['tanaka_end', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toEqual(
        expect.arrayContaining(['grammar:g-rashii', 'grammar:g-n-datte', 'grammar:g-sou-desu-denbun']),
      )
    })
  }

  it('react: both fine options go on; the slip goes to react_again with the two remaining', () => {
    for (const i of [0, 1]) {
      const r = start(fm, 'react')
      r.choose(i)
      expect(nodeOf(r)).toBe('nakamura_who')
    }
    const c = node(fm, 'react')
    if (c.type !== 'choice') throw new Error('react')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'react')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('react_again')
    const a = node(fm, 'react_again')
    if (a.type !== 'choice') throw new Error('react_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('部長に'))).toBe(false)
    for (const i of [0, 1]) {
      const r2 = start(fm, 'react_again')
      r2.choose(i)
      expect(nodeOf(r2)).toBe('nakamura_who')
    }
  })

  it('think: both options lead to tanaka_end', () => {
    for (const i of [0, 1]) {
      const r = start(fm, 'think')
      r.choose(i)
      expect(nodeOf(r)).toBe('tanaka_end')
    }
  })

  it('teaches らしい, んだって and the tax line', () => {
    expect(text(fm, 'nakamura_rumour')).toContain('発表されるらしい')
    expect(text(fm, 'nakamura_explain')).toContain('異動するらしい')
    expect(text(fm, 'tanaka_ask')).toContain('異動するんだって？')
    expect(text(fm, 'tanaka_receipts')).toContain('入るんだって')
    expect(text(fm, 'nakamura_tax')).toContain('十万円を超えると')
    expect(text(fm, 'nakamura_tax')).toContain('明日からだそうですね')
  })

  it('every accepted answer goes on (tell_q)', () => {
    const n = node(fm, 'tell_q')
    if (n.type !== 'input') throw new Error('tell_q')
    for (const a of n.accept) {
      const r = start(fm, 'tell_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('tanaka_laugh')
    }
  })

  it.each(['はい', '異動です', '田中先輩が異動するそうです', '月曜日に人事異動が発表されるそうです'])('tell_q rejects %s', (a) => {
    expect(start(fm, 'tell_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
