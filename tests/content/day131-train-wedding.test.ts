// Scripted playthrough of the real day131-train-wedding quest (content/quests/day131/train-wedding.yaml) with QuestRunner.
// Day 131, 夜 (Fri 9 Apr, all profiles): the 十九時 新幹線 home for the wedding; reclining all the way without a word is
// the slip; だろう・だろうと思う (new) on the ticker and in her thoughts; the typed forecast to 母; 父 at the 改札.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day131/train-wedding.yaml', 'utf8')
const qs: Partial<Record<(typeof ALL_PROFILES)[number], CompiledQuest>> = {}
const fresh = (): StoryState => ({
  day: 131,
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
const start = (id: string) => new QuestRunner({ ...q(), start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(quest: CompiledQuest, recline: number, weather: string, practice: number, greet: number) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['platform', 'board', 'seat', 'depart', 'announce'])
  r.choose(recline)
  if (recline === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['recline_slip'])
    r.choose(0)
  }
  walk(r, ['ticker', 'forecast', 'mama_line'])
  expect(r.submit(weather)).toEqual({ correct: true })
  walk(r, ['mama_ok', 'window', 'speech'])
  r.choose(practice)
  walk(r, ['cry', 'doze', 'arrive'])
  r.choose(greet)
  walk(r, ['chichi_car', 'stars', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day131-train-wedding playthrough', () => {
  it('every profile plays through; the target and the review are taught; no flags', () => {
    for (const p of ALL_PROFILES) {
      const r = play(q(p), 0, '晴れるって', 0, 0)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-darou-to-omou', 'g-deshou']) expect(r.state.taughtToday, p).toContain(`grammar:${g}`)
    }
  })

  it('the other options and the slip path reach the end', () => {
    play(q(), 1, '明日は晴れるみたい', 1, 1)
    play(q('m-m'), 2, '暖かくなるって', 0, 1)
  })

  it('slip: reclining all the way without a word gets a note, then only the two apologies', () => {
    const c = q().nodes.recline
    if (c?.type !== 'choice') throw new Error('recline')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const a = q().nodes.recline_again
    if (a?.type !== 'choice') throw new Error('recline_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('一気に'))).toBe(false)
  })

  it('the forecast: every accepted answer works; rain or cloud is rejected', () => {
    const n = q().nodes.weather_q
    if (n?.type !== 'input') throw new Error('weather_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) for (const typed of [a.raw, a.readingNorm]) expect(start('weather_q').submit(typed), typed).toEqual({ correct: true })
    for (const a of ['雨', '雨だって', '曇り', '寒いって', '晴れない']) expect(start('weather_q').submit(a), a).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(text(q(), 'board')).toContain('十九時発')
    expect(text(q(), 'ticker')).toContain('一日になるだろう')
    expect(text(q(), 'window')).toContain('きっときれいだろう')
    expect(text(q(), 'cry')).toContain('私が泣いてしまうだろうと思う')
    expect(text(q('m-f'), 'cry')).toContain('僕が泣いてしまうだろうと思う')
    expect(text(q('m-f'), 'seat')).toContain('スーツの入った袋')
    expect(text(q(), 'seat')).toContain('ドレスの入った袋')
    expect(text(q(), 'arrive')).toContain('十時五十分')
    expect(text(q(), 'speech')).toContain('今度、名古屋に遊びに行かせてね')
    expect(text(q(), 'close')).toBe('明日はきっと、晴れるだろう。')
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(q().nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
