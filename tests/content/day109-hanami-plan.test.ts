// Scripted playthrough of the real day109-hanami-plan quest (content/quests/day109/hanami-plan.yaml) with QuestRunner.
// Day 109, 昼 at the office (Thu 18 Mar; all profiles): 部長 fixes the team 花見 for Fri 2 Apr (夜桜, 中央公園, also 高橋さん's
// welcome); the park's rule means someone stays with the sheet (いるしかない); typed: 早めに行くしかないですね (plain plans
// branch); 部長: leave at 三時; making 高橋さん pay is the slip; ようにしている review; 下見 after work.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day109/hanami-plan.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 109,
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

function play(q: CompiledQuest, answer: string, via: string | null, kaihi: number, habit: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'nakamura_ok', 'nakamura_takahashi', 'suzuki_takahashi', 'nakamura_news', 'suzuki_plan', 'nakamura_shika', 'suzuki_work'])
  expect(nodeOf(r)).toBe('how_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  if (via) walk(r, [via])
  walk(r, ['buchou_hear', 'suzuki_thanks', 'nakamura_time', 'nakamura_kaihi'])
  expect(nodeOf(r)).toBe('kaihi')
  r.choose(kaihi)
  if (kaihi === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('kaihi_again')
    r.choose(1)
  }
  walk(r, ['nakamura_shuyaku', 'nakamura_youni'])
  r.choose(habit)
  walk(r, ['nakamura_shitami', 'suzuki_go', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day109-hanami-plan playthrough', () => {
  it('every path reaches the end and teaches しかない', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, '部長にお願いして、早めに行くしかないですね', null, 0, 0),
        play(q, '部長に相談しましょう', 'nakamura_agree', 2, 1),
        play(q, '早退するしかないですね', null, 1, 0),
      ]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-shika-nai', 'grammar:g-you-ni-shite-iru']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: making the guest of honour pay gets a note, then only the two remaining options', () => {
    const kaihi = node(fm, 'kaihi')
    if (kaihi.type !== 'choice') throw new Error('kaihi')
    expect(kaihi.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'kaihi_again')
    if (again.type !== 'choice') throw new Error('kaihi_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('同じように払って'))).toBe(false)
  })

  it('the date, the rule, the times and the targets are in the text', () => {
    expect(text(fm, 'nakamura_ok')).toContain('四月二日の金曜日、夜桜で決定')
    expect(text(fm, 'nakamura_takahashi')).toContain('歓迎会も兼ねて')
    expect(text(fm, 'nakamura_news')).toContain('当日の朝六時から')
    expect(text(fm, 'nakamura_news')).toContain('離れるのは禁止')
    expect(text(fm, 'nakamura_shika')).toContain('いるしかない')
    expect(text(fm, 'nakamura_agree')).toContain('行くしかない')
    expect(text(fm, 'buchou_hear')).toContain('三時に出ていい')
    expect(text(fm, 'nakamura_time')).toContain('六時半ごろ')
    expect(text(fm, 'nakamura_youni')).toContain('持っていくようにしてる')
  })

  it('every accepted answer goes to its node', () => {
    const n = node(fm, 'how_q')
    if (n.type !== 'input') throw new Error('how_q')
    const lists: [string, { raw: string }[]][] = [[n.next, n.accept]]
    for (const b of n.branches ?? []) lists.push([b.next, b.accept])
    expect(lists.map(([next]) => next)).toEqual(['buchou_hear', 'nakamura_agree'])
    for (const [next, list] of lists) {
      for (const a of list) {
        const r = start(fm, 'how_q')
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['はい', 'わかりました', 'しかたないですね', 'シートを置いて行きましょう'])('how_q rejects %s', (a) => {
    expect(start(fm, 'how_q').submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day109.yaml: the 花見 plan at 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day109.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day109-hanami-plan', location: 'office', time: '昼' })
  })
})
