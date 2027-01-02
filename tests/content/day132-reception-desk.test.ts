// Scripted playthrough of the real day132-reception-desk quest (content/quests/day132/reception-desk.yaml) with QuestRunner.
// Day 132, 昼 (Sat 10 Apr, all profiles): the 受付 at ホテルさくら坂; the typed greeting, her name (申します), the ご祝儀
// out of the ふくさ (handing over the bundle with one hand is the slip), the 芳名帳, the cloakroom question; 謙譲語 and
// どんなに〜ても review; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day132/reception-desk.yaml', 'utf8')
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
const start = (id: string) => new QuestRunner({ ...q(), start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

function play(quest: CompiledQuest, reply: number, fukusa: number, cloak: string) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['car', 'mama_fukusa', 'hotel', 'keiko'])
  r.choose(reply)
  walk(r, ['keiko_desk', 'desk'])
  expect(r.submit('本日はおめでとうございます')).toEqual({ correct: true })
  walk(r, ['uketsuke_name', 'name'])
  r.choose(fukusa)
  if (fukusa === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['fukusa_slip'])
    r.choose(1)
  }
  walk(r, ['azukari', 'houmei', 'sign', 'seating'])
  expect(r.submit(cloak)).toEqual({ correct: true })
  walk(r, ['cloak', 'chart', 'shota', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day132-reception-desk playthrough', () => {
  it('every profile plays through; both review points taught; no flags', () => {
    for (const p of ALL_PROFILES) {
      const r = play(q(p), 0, 0, 'クロークはどちらですか')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-tokubetsu-kenjougo', 'g-donna-ni-temo']) expect(r.state.taughtToday, p).toContain(`grammar:${g}`)
    }
  })

  it('the other options and the slip path reach the end', () => {
    play(q(), 1, 1, '上着を預けたいんですが')
    play(q('m-f'), 1, 2, 'すみません、クロークはどこですか')
  })

  it('slip: the ふくさ bundle with one hand gets a note, then only the two good ways', () => {
    const c = q().nodes.fukusa
    if (c?.type !== 'choice') throw new Error('fukusa')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const a = q().nodes.fukusa_again
    if (a?.type !== 'choice') throw new Error('fukusa_again')
    expect(a.options).toHaveLength(2)
    expect(a.options.some((o) => o.text.raw.includes('片手'))).toBe(false)
  })

  it('both inputs: every accepted answer works; casual or unrelated answers are rejected', () => {
    for (const id of ['greet_q', 'cloak_q']) {
      const n = q().nodes[id]
      if (n?.type !== 'input') throw new Error(id)
      expect(n.branches ?? []).toHaveLength(0)
      for (const a of n.accept) for (const typed of [a.raw, a.readingNorm]) expect(start(id).submit(typed), typed).toEqual({ correct: true })
    }
    for (const a of ['おめでとう', 'こんにちは', 'お願いします', '結婚おめでとう']) expect(start('greet_q').submit(a), a).toEqual({ correct: false })
    for (const a of ['トイレはどこですか', 'チャペルはどこですか', 'クローク']) expect(start('cloak_q').submit(a), a).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(text(q(), 'car')).toContain('十時、母の運転で')
    expect(text(q(), 'hotel')).toContain('十時半、ホテルさくら坂')
    expect(text(q(), 'mama_fukusa')).toContain('どんなに混んでいても')
    expect(text(q(), 'name')).toContain('新婦のいとこの{player}と申します')
    expect(text(q(), 'azukari')).toContain('お預かりいたします')
    expect(text(q(), 'seating')).toContain('挙式は十一時から')
    expect(text(q(), 'seating')).toContain('ご案内に参ります')
    expect(text(q(), 'shota')).toContain('絶対泣かない')
    expect(text(q('m-m'), 'shota')).toContain('{player}くん')
    expect(text(q('m-m'), 'keiko')).toContain('{player}くん')
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(q().nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
