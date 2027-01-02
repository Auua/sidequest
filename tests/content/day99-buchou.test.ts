// Scripted playthrough of the real day99-buchou quest (content/quests/day99/buchou.yaml) with QuestRunner.
// Day 99, 夕方 in the 会議室 (Mon 8 Mar; all profiles): 部長's talk about April — 担当することになった, a new hire to
// mentor (来ることになった), 鈴木さんにテストを書かせる; sitting in the 上座 is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day99/buchou.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 99,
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

function play(q: CompiledQuest, seat: number, pick: number, first: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'room'])
  expect(nodeOf(r)).toBe('seat')
  r.choose(seat)
  if (seat === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('seat_again')
    r.choose(pick)
  }
  walk(r, ['buchou_enter', 'buchou_role', 'buchou_new'])
  r.choose(pick)
  expect(nodeOf(r)).toBe('buchou_suzuki')
  r.advance()
  r.choose(first)
  walk(r, ['buchou_good', 'buchou_honest'])
  r.choose(pick)
  walk(r, ['buchou_last', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day99-buchou playthrough', () => {
  it('every path reaches the end and reviews ことになる and the causative', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, 0, 0, 0), play(q, 1, 1, 1), play(q, 2, 0, 2), play(q, 2, 1, 0)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-koto-ni-natte-iru', 'grammar:g-shieki-ni-wo']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(16)
      }
    }
  })

  it('slip: the 上座 gets a note, then only the two remaining options', () => {
    const seat = node(fm, 'seat')
    if (seat.type !== 'choice') throw new Error('seat')
    expect(seat.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'seat_again')
    if (again.type !== 'choice') throw new Error('seat_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('窓側'))).toBe(false)
  })

  it('the review grammar is in the text', () => {
    expect(text(fm, 'buchou_role')).toContain('担当することになった')
    expect(text(fm, 'buchou_new')).toContain('来ることになった')
    expect(text(fm, 'buchou_suzuki')).toContain('鈴木さんに書かせる')
    expect(text(fm, 'buchou_good')).toContain('手順書を読ませて')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day99.yaml: the new role at 昼, then 部長 at 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day99.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day99-buchou', location: 'office', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
