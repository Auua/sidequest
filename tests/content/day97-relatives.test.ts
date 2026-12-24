// Scripted playthrough of the real day97-relatives quest (content/quests/day97/relatives.yaml) with QuestRunner.
// Day 97, 夜 (Sat 6 Mar; all profiles): the relatives at the 実家; not lifting your glass is the slip; なんか／なんて (new)
// in every profile; ことがある review; f-m: 恵子おばさん asks about ハルト, other profiles deflect (私なんか／僕なんか).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 97,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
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
const node = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (!n) throw new Error(id)
  return n
}
const text = (q: CompiledQuest, id: string): string => {
  const n = node(q, id)
  return 'text' in n && n.text ? n.text.raw : ''
}
const start = (q: CompiledQuest, id: string, flags: Record<string, string> = {}) =>
  new QuestRunner({ ...q, start: id }, fresh(flags))

/** The slip option `pick` gets a note, then the `_again` choice offers only the two others. */
function slip(q: CompiledQuest, id: string, pick: number, again: string, then: string, banned: string) {
  const c = node(q, id)
  if (c.type !== 'choice') throw new Error(id)
  expect(c.options.filter((o) => o.etiquette).length).toBe(1)
  const r = start(q, id)
  r.choose(pick)
  expect(r.view().kind).toBe('feedback')
  r.advance()
  expect(nodeOf(r)).toBe(again)
  const a = node(q, again)
  if (a.type !== 'choice') throw new Error(again)
  expect(a.options).toHaveLength(2)
  expect(a.options.some((o) => o.text.raw.includes(banned))).toBe(false)
  r.choose(1)
  expect(nodeOf(r)).toBe(then)
}

function minimums(src: string, q: CompiledQuest) {
  expect(parseQuestYaml(src).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}

const SRC = readFileSync('content/quests/day97/relatives.yaml', 'utf8')
const qs: Record<string, CompiledQuest> = {}

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) qs[p] = await compileFixture(SRC, p)
}, 90000)

function play(q: CompiledQuest, pick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['evening', 'shota_cake', 'mama_nanka'])
  r.choose(pick)
  walk(r, ['poured', 'mama_bike'])
  r.choose(pick)
  expect(nodeOf(r)).toBe('keiko_love')
  r.choose(pick)
  walk(r, ['love_reply'])
  r.choose(pick)
  walk(r, ['obaa_save', 'ojii_nante', 'leave', 'wave', 'room'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  return r
}

describe('day97-relatives playthrough', () => {
  it('every profile reaches the end and is taught なんか／なんて and ことがある', () => {
    for (const q of Object.values(qs)) {
      for (const pick of [0, 1]) {
        const r = play(q, pick)
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-nanka-nante', 'grammar:g-koto-ga-aru-mo']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(16)
      }
    }
  })

  it('slip: leaving the glass on the table gets a note, then only the two remaining options', () => {
    slip(qs['f-m']!, 'pour', 2, 'pour_again', 'poured', 'テーブルに置いたまま')
  })

  it('なんか／なんて is in nodes every profile plays', () => {
    for (const q of Object.values(qs)) {
      expect(text(q, 'mama_nanka')).toContain('ケーキなんか')
      expect(text(q, 'ojii_nante')).toContain('集まれるなんて')
      const m = node(q, 'keiko_marry')
      if (m.type !== 'choice') throw new Error('keiko_marry')
      for (const o of m.options) expect(o.text.raw).toContain('結婚なんて')
    }
  })

  it('f-m asks about ハルト; the other profiles deflect and never name him', () => {
    expect(text(qs['f-m']!, 'keiko_love')).toContain('ハルトさん')
    const lr = node(qs['f-m']!, 'love_reply')
    expect(lr.type === 'line' && lr.speaker).toBe('mama')
    expect(text(qs['f-m']!, 'room')).toContain('ハルト')
    for (const p of ['f-f', 'm-f', 'm-m']) {
      const q = qs[p]!
      for (const id of Object.keys(q.nodes)) expect(text(q, id)).not.toContain('ハルト')
      const c = node(q, 'keiko_love')
      if (c.type !== 'choice') throw new Error('keiko_love')
      for (const o of c.options) expect(o.text.raw).toMatch(p.startsWith('m') ? /僕なんか/ : /私なんか/)
    }
    expect(text(qs['m-f']!, 'pour')).toContain('くん')
    expect(text(qs['f-f']!, 'pour')).toContain('ちゃん')
  })

  it('is for all profiles and meets the authoring minimums', () => minimums(SRC, qs['f-m']!))
})
