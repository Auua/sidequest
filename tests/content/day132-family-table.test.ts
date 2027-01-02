// Scripted playthrough of the real day132-family-table quest (content/quests/day132/family-table.yaml) with QuestRunner.
// Day 132, 夜 at the 実家 (Sat 10 Apr, all profiles): the relatives after the wedding; はずがない／はずはない／はずだった
// (new) on lines every profile sees; pouring her own tea first is the slip; f-m: 恵子おばさん asks about ハルト; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day132/family-table.yaml', 'utf8')
const qs: Partial<Record<(typeof ALL_PROFILES)[number], CompiledQuest>> = {}
const fresh = (): StoryState => ({
  day: 132,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ALL_PROFILES) qs[p] = await compileFixture(SRC, p)
}, 90000)

const q = (p: (typeof ALL_PROFILES)[number] = 'f-m'): CompiledQuest => {
  const r = qs[p]
  if (!r) throw new Error(p)
  return r
}
const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const text = (quest: CompiledQuest, id: string): string => {
  const n = quest.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const speaker = (quest: CompiledQuest, id: string): string | undefined => {
  const n = quest.nodes[id]
  return n && 'speaker' in n ? (n.speaker as string | undefined) : undefined
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(quest: CompiledQuest, reply: number, tea: number, ask: number) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['evening', 'shota_hazu', 'keiko_hazu', 'ojii_hazu', 'mama_hazu'])
  r.choose(reply)
  walk(r, ['oji_praise'])
  r.choose(tea)
  if (tea === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tea_slip'])
    r.choose(1)
  }
  walk(r, ['tea_done'])
  r.choose(ask)
  walk(r, ['keiko_answer', 'obaa', 'mama_tomorrow', 'leave', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day132-family-table playthrough', () => {
  it('every profile plays through; the はず target and review are taught in each; no flags', () => {
    for (const p of ALL_PROFILES) {
      const r = play(q(p), 0, 0, 0)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-hazu-ga-nai', 'g-hazu-desu']) expect(r.state.taughtToday, p).toContain(`grammar:${g}`)
    }
  })

  it('the other options and the slip path reach the end', () => {
    for (const p of ALL_PROFILES) play(q(p), 1, 2, 1)
    play(q(), 1, 1, 0)
  })

  it('slip: pouring her own tea first gets a note, then only the two good ways', () => {
    const c = q().nodes.tea
    if (c?.type !== 'choice') throw new Error('tea')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const a = q().nodes.tea_again
    if (a?.type !== 'choice') throw new Error('tea_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('自分の湯のみ'))).toBe(false)
  })

  it('the はず lines are the same in every profile; ハルト only in f-m', () => {
    for (const p of ALL_PROFILES) {
      expect(text(q(p), 'shota_hazu')).toContain('泣くはずがない')
      expect(text(q(p), 'keiko_hazu')).toContain('泣かないはずはない')
      expect(text(q(p), 'ojii_hazu')).toContain('雨のはずだった')
      expect(text(q(p), 'mama_hazu')).toContain('三十秒のはずだったのに')
      for (const id of Object.keys(q(p).nodes)) {
        const n = q(p).nodes[id]
        const all = JSON.stringify(n)
        if (p !== 'f-m') expect(all, `${p} ${id}`).not.toContain('ハルト')
      }
    }
    expect(text(q(), 'keiko_ask')).toContain('ハルトさん')
    expect(speaker(q(), 'keiko_answer')).toBe('mama')
    expect(speaker(q('f-f'), 'keiko_answer')).toBe('oji')
    expect(text(q(), 'close')).toContain('ハルトから')
    expect(text(q('m-f'), 'keiko_ask')).toContain('{player}くん')
  })

  it('canon facts', () => {
    expect(text(q(), 'evening')).toContain('夜七時')
    expect(text(q(), 'leave')).toContain('九時、翔太くんの運転')
    expect(text(q(), 'mama_tomorrow')).toContain('健太さんたちが来る')
    expect(text(q(), 'mama_tomorrow')).toContain('お守り')
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(q().nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
