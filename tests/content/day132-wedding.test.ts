// Scripted playthrough of the real day132-wedding quest (content/quests/day132/wedding.yaml) with QuestRunner.
// Day 132, 昼 (Sat 10 Apr, all profiles): the chapel ceremony, the 披露宴, 拓也さん, her message (typed first line; the
// old 離れて sentence is the slip and she recovers); がたい (new) on lines every profile sees; no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day132/wedding.yaml', 'utf8')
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

function play(quest: CompiledQuest, greet: number, mid: number, wish: number, reply: number) {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['chapel', 'enter', 'vows', 'shinjigatai', 'hirouen', 'takuya'])
  r.choose(greet)
  walk(r, ['takuya_speech', 'shikai', 'stand'])
  expect(r.submit('美咲ちゃん、拓也さん、ご結婚おめでとうございます')).toEqual({ correct: true })
  walk(r, ['speech_child'])
  r.choose(mid)
  if (mid === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['mid_slip'])
    r.choose(0)
  }
  r.choose(wish)
  walk(r, ['speech_end', 'applause', 'misaki'])
  r.choose(reply)
  walk(r, ['close', 'diary'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day132-wedding playthrough', () => {
  it('every profile plays through; がたい and the keigo review are taught; no flags', () => {
    for (const p of ALL_PROFILES) {
      const r = play(q(p), 0, 0, 0, 0)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-gatai', 'g-tokubetsu-kenjougo']) expect(r.state.taughtToday, p).toContain(`grammar:${g}`)
    }
  })

  it('the other options and the slip path reach the end', () => {
    play(q(), 1, 1, 1, 1)
    play(q('m-f'), 0, 2, 1, 0)
  })

  it('slip: 離れて gets a note, then two recoveries without a 忌み言葉', () => {
    const c = q().nodes.speech_mid
    if (c?.type !== 'choice') throw new Error('speech_mid')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const a = q().nodes.mid_again
    if (a?.type !== 'choice') throw new Error('mid_again')
    expect(a.options).toHaveLength(2)
    for (const o of a.options) for (const w of ['離れ', '別れ', '切れ', '終わ', 'また']) expect(o.text.raw).not.toContain(w)
    for (const id of ['speech_wish']) {
      const n = q().nodes[id]
      if (n?.type !== 'choice') throw new Error(id)
      for (const o of n.options) for (const w of ['離れ', '別れ', '切れ', '終わ', 'また']) expect(o.text.raw).not.toContain(w)
    }
  })

  it('the first line: every accepted answer works; names alone or casual forms are rejected', () => {
    const n = q().nodes.open_q
    if (n?.type !== 'input') throw new Error('open_q')
    for (const a of n.accept) for (const typed of [a.raw, a.readingNorm]) expect(start('open_q').submit(typed), typed).toEqual({ correct: true })
    for (const a of ['美咲ちゃん、拓也さん', 'おめでとう', '結婚おめでとう', 'ありがとうございます']) expect(start('open_q').submit(a), a).toEqual({ correct: false })
  })

  it('canon facts and target lines (the がたい lines are in every profile)', () => {
    for (const p of ALL_PROFILES) {
      expect(text(q(p), 'enter')).toContain('言葉では表しがたいほどきれいだった')
      expect(text(q(p), 'shinjigatai')).toContain('信じがたい')
      expect(text(q(p), 'diary')).toBe('忘れがたい一日となりました。')
    }
    expect(text(q('m-m'), 'shinjigatai')).toContain('僕の手を引いて')
    expect(text(q(), 'chapel')).toContain('十一時。三階のチャペル')
    expect(text(q(), 'hirouen')).toContain('十二時、披露宴')
    expect(text(q(), 'speech_end')).toContain('今度、名古屋に遊びに行かせてね')
    expect(text(q(), 'speech_end')).toContain('お祝いの言葉とさせていただきます')
    expect(text(q(), 'misaki')).toContain('絶対泣かないって決めてたのに')
  })

  it('meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(q().nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })
})
