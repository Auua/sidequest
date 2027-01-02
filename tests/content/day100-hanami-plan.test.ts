// Scripted playthrough of the real day100-hanami-plan quest (content/quests/day100/hanami-plan.yaml) with QuestRunner.
// Day 100, 昼 at the office (Tue 9 Mar; all profiles): the team 花見 planned after the 開花予想 — 場所によって違う,
// 満開が四月一日だとすれば (typed: 二日の金曜日がいいです; 一日, the weekend and 三十一日 branch), tentatively Fri 2 Apr;
// leaving the 場所取り all to 鈴木さん is the slip; といい and はずです review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day100/hanami-plan.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 100,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  mf = await compileFixture(SRC, 'm-f')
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

function play(q: CompiledQuest, day: string, via: string | null, spot: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'forecast', 'nakamura_plan', 'suzuki_q', 'tanaka_place', 'nakamura_year', 'nakamura_cond'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(day)).toEqual({ correct: true })
  if (via) walk(r, [via])
  walk(r, ['nakamura_fri', 'tanaka_yokohama', 'nakamura_invite', 'tanaka_reply', 'nakamura_rain', 'nakamura_basho', 'suzuki_me'])
  expect(nodeOf(r)).toBe('spot')
  r.choose(spot)
  if (spot === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('spot_again')
    r.choose(1)
  }
  walk(r, ['suzuki_relief', 'tanaka_tip', 'nakamura_close', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day100-hanami-plan playthrough', () => {
  it('every path reaches the end and teaches によって and とすれば', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, '二日の金曜日がいいです', null, 0),
        play(q, '一日がいいです', 'nakamura_thu', 1),
        play(q, '土曜日がいいです', 'nakamura_weekend', 2),
        play(q, '三十一日がいいです', 'nakamura_early', 0),
        play(q, '4月2日がいいです', null, 2),
      ]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-ni-yotte-chigau', 'grammar:g-to-sureba', 'grammar:g-to-ii-tara-ii', 'grammar:g-hazu-desu']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: leaving the spot to 鈴木さん alone gets a note, then only the two remaining options', () => {
    const spot = node(fm, 'spot')
    if (spot.type !== 'choice') throw new Error('spot')
    expect(spot.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'spot_again')
    if (again.type !== 'choice') throw new Error('spot_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('がんばって'))).toBe(false)
  })

  it('the target grammar, the forecast and the tentative date are in the text', () => {
    expect(text(fm, 'tanaka_place')).toContain('場所によって、咲く時期が違う')
    expect(text(fm, 'nakamura_year')).toContain('年によっても違う')
    expect(text(fm, 'nakamura_cond')).toContain('満開が四月一日だとすれば')
    expect(text(fm, 'nakamura_fri')).toContain('だとすると')
    expect(text(fm, 'tanaka_reply')).toContain('来るとしたら')
    expect(text(fm, 'forecast')).toContain('開花　三月二十四日ごろ')
    expect(text(fm, 'forecast')).toContain('満開　四月一日ごろ')
    expect(text(fm, 'nakamura_rain')).toContain('四月二日の金曜日で、仮決定')
    expect(text(fm, 'tanaka_tip')).toContain('持っていくといいよ')
  })

  it('every accepted answer goes to its node', () => {
    const n = node(fm, 'when_q')
    if (n.type !== 'input') throw new Error('when_q')
    const lists: [string, { raw: string }[]][] = [['nakamura_fri', n.accept]]
    for (const b of n.branches ?? []) lists.push([b.next, b.accept])
    expect(lists.map(([next]) => next)).toEqual(['nakamura_fri', 'nakamura_thu', 'nakamura_weekend', 'nakamura_early'])
    for (const [next, list] of lists) {
      for (const a of list) {
        const r = start(fm, 'when_q')
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['はい', 'わかりません', 'いつでもいいです', '月曜日がいいです', '二十四日がいいです'])('when_q rejects %s', (a) => {
    expect(start(fm, 'when_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day100.yaml: the 花見 plan at 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day100.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day100-hanami-plan', location: 'office', time: '昼' })
  })
})
