// Scripted playthrough of the real day153-train-home quest (content/quests/day153/train-home.yaml) with QuestRunner.
// Day 153, 朝, the 七時 新幹線 home (Sat 1 May; all profiles): the crowded platform (news 153), the suitcase (leaving it in
// the aisle is the slip), tunnels, a river with carp streamers, 母's LINE (typed arrival time), 父 at the 改札 at 十時十分.
// f-m: ハルト at the gates since 六時, his greeting practice, her hand, his short greeting to 父. Targets g-wo-tsuuka and
// g-goro on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day153/train-home.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 153,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const toTyped = (q: CompiledQuest, luggage: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['platform', 'gate_talk', 'board', 'jiyuuseki', 'seat'])
  expect(nodeOf(r)).toBe('luggage')
  if (luggage === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['luggage_slip'])
    expect(nodeOf(r)).toBe('luggage_again')
    r.choose(1)
  } else r.choose(luggage)
  walk(r, ['depart', 'breakfast', 'mama_line'])
  expect(nodeOf(r)).toBe('time_q')
  return r
}
const play = (q: CompiledQuest, luggage: 0 | 1 | 'slip', time: string, a: 0 | 1) => {
  const r = toTyped(q, luggage)
  r.submit(time)
  walk(r, ['mama_ok', 'tunnels', 'bridge', 'nerves'])
  r.choose(a)
  walk(r, ['hand_after', 'announce', 'arrive', 'chichi'])
  r.choose(a)
  walk(r, ['greet_reply', 'chichi_car', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day153-train-home playthrough', () => {
  it.each([
    [0, '十時十分に着く', 0],
    [1, '十時ごろ', 1],
    ['slip', '10時10分着', 0],
    ['slip', '乗れたよ。十時過ぎに着く', 1],
  ] as const)('luggage %s, typed %s, choices %s: both targets taught, no flags', (luggage, time, a) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, luggage, time, a)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-wo-tsuuka', 'g-goro']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('the typed time rejects other hours and a bare reply', () => {
    for (const bad of ['十一時', '九時に着く', '乗れたよ', 'はい']) {
      const r = toTyped(ff, 0)
      r.submit(bad)
      expect(nodeOf(r), bad).toBe('time_q')
    }
  })

  it('targets sit on lines every profile sees, with no variants', () => {
    const where: Record<string, string[]> = {
      'g-wo-tsuuka': ['depart', 'tunnels', 'bridge', 'close'],
      'g-goro': ['mama_line', 'mama_ok', 'announce', 'close'],
    }
    const src = SRC.split('\n')
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mm]) {
          const n = q.nodes[id]
          expect(n && 'teachIds' in n ? n.teachIds : [], `${id} ${g}`).toContain(`grammar:${g}`)
        }
        const start = src.findIndex((l) => l === `  ${id}:`)
        const block = src.slice(start + 1, src.findIndex((l, i) => i > start && /^ {2}\w+:$/.test(l)))
        expect(block.some((l) => l.includes('variants:')), id).toBe(false)
      }
    for (const q of [fm, ff, mm]) {
      expect(lineOf(q, 'tunnels').text.raw).toContain('トンネルを抜ける')
      expect(lineOf(q, 'bridge').text.raw).toContain('鉄橋を渡った')
      expect(lineOf(q, 'mama_ok').text.raw).toContain('お昼ごろには')
    }
  })

  it('slip: the suitcase in the aisle gets a note, then only rack or feet', () => {
    const opts = choiceOf(fm, 'luggage').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('通路')
    const again = choiceOf(fm, 'luggage_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('通路に置')
  })

  it('f-m: ハルト at the gates, seats D・E, his greeting to 父; others alone in car seven', () => {
    expect(lineOf(fm, 'platform').text.raw).toContain('ハルト')
    expect(lineOf(fm, 'gate_talk').speaker).toBe('partner')
    expect(lineOf(fm, 'seat').text.raw).toContain('十号車')
    expect(lineOf(fm, 'greet_reply').speaker).toBe('partner')
    expect(lineOf(fm, 'greet_reply').text.raw).toContain('ハルトです')
    expect(lineOf(fm, 'chichi').text.raw).toContain('ハルトさん')
    for (const q of [ff, mm]) {
      for (const id of ['platform', 'gate_talk', 'seat', 'nerves', 'hand_after', 'chichi', 'greet_reply', 'chichi_car'])
        expect(lineOf(q, id).text.raw, id).not.toContain('ハルト')
      expect(lineOf(q, 'seat').text.raw).toContain('七号車')
      expect(lineOf(q, 'greet_reply').speaker).toBe('chichi')
      for (const o of choiceOf(q, 'hand').options) expect(o.text.raw).not.toContain('ハルト')
    }
  })
})
