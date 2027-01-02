// Scripted playthrough of the real day80-lost-property quest (content/quests/day80/lost-property.yaml) with QuestRunner.
// Day 80, 朝 at the station's lost-property office (Wed 17 Feb, 春一番; all profiles): the wind takes her scarf
// (たところで), she reports it (typed: what, where, colour), the second scarf shown is hers (あった！), handed in
// by a student who found it at the bottom of the 南口 stairs (たところに). The slip is rapping on the window.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day80/lost-property.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 80,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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

function play(q: CompiledQuest, waitPick: number, featurePick: number, notItPick: number, idPick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'chase', 'sign', 'counter'])
  r.choose(waitPick)
  walk(r, ['staff_hi'])
  expect(r.submit('マフラー')).toEqual({ correct: false })
  expect(r.submit('マフラーを落としてしまったんですが')).toEqual({ correct: true })
  walk(r, ['staff_where'])
  expect(r.submit('南口です')).toEqual({ correct: false })
  expect(r.submit('北口の階段を上がったところです')).toEqual({ correct: true })
  walk(r, ['staff_form', 'form'])
  expect(r.submit('黒です')).toEqual({ correct: false })
  expect(r.submit('グレーです')).toEqual({ correct: true })
  walk(r, ['staff_feature'])
  r.choose(featurePick)
  walk(r, ['staff_check', 'first_one'])
  r.choose(notItPick)
  walk(r, ['second_one', 'atta', 'staff_found'])
  r.choose(idPick)
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('ありがとうございました。本当に助かりました')).toEqual({ correct: true })
  walk(r, ['staff_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  return r
}

describe('day80-lost-property playthrough', () => {
  it('every option path reaches the end and teaches both grammar points', () => {
    for (const q of [fm, mm]) {
      for (const [w, f, n, i] of [[0, 0, 0, 0], [1, 1, 1, 1]] as const) {
        const r = play(q, w, f, n, i)
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ta-tokoro-ni', 'grammar:g-atta']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: rapping on the window gets a note, then only the two remaining options', () => {
    const wait = node(fm, 'wait')
    if (wait.type !== 'choice') throw new Error('wait')
    expect(wait.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'wait')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('wait_again')
    const again = node(fm, 'wait_again')
    if (again.type !== 'choice') throw new Error('wait_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('たたいて'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('staff_hi')
  })

  it('the grammar is in the text: たところで／たところに, あった！', () => {
    expect(text(fm, 'open')).toContain('上がったところで')
    expect(text(fm, 'sign')).toContain('入ったところ')
    expect(text(fm, 'staff_found')).toContain('下りたところに')
    expect(text(fm, 'atta')).toContain('あった！')
    expect(text(fm, 'chase')).toContain('母がくれた')
    expect(text(fm, 'chase')).toContain('グレー')
  })

  it('every accepted answer goes on', () => {
    for (const [id, next] of [['explain_q', 'staff_where'], ['place_q', 'staff_form'], ['colour_q', 'staff_feature'], ['thanks_q', 'staff_bye']] as const) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      for (const a of n.accept) {
        const r = start(fm, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each([
    ['explain_q', '傘を落としました'],
    ['explain_q', 'はい'],
    ['place_q', '電車の中です'],
    ['place_q', '北口の階段を下りたところです'],
    ['colour_q', '赤です'],
    ['thanks_q', 'ありがとう'],
    ['thanks_q', 'すみません'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day80.yaml: the lost-property office (station, away lost-found, 朝) comes first', () => {
    const day = parseDayYaml(readFileSync('content/days/day80.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day80-lost-property', location: 'station', away: 'lost-found', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
