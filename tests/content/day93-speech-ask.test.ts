// Scripted playthrough of the real day93-speech-ask quest (content/quests/day93/speech-ask.yaml).
// Day 93, 昼 at the office (Tue 2 Mar; all profiles): 部長 asks her to give the farewell speech (choices only); offering
// to ask 田中先輩 what to say is the slip; ばいい and たりしない (new), 疑問詞＋ばいいですか review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day93/speech-ask.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 93,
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

function play(q: CompiledQuest, pick: number, slip: boolean) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_ask', 'buchou_why'])
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('reply_again')
  }
  r.choose(pick)
  expect(nodeOf(r)).toBe('ask')
  r.choose(pick)
  walk(r, ['buchou_answer', 'buchou_long', 'nakamura_hear', 'nakamura_tease'])
  r.choose(pick)
  walk(r, ['nakamura_flowers', 'buchou_paper'])
  r.choose(pick)
  walk(r, ['tanaka_back'])
  r.choose(pick)
  walk(r, ['tanaka_smile', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day93-speech-ask playthrough', () => {
  it('every path reaches the end and teaches ばいい and たりしない', () => {
    for (const q of [fm, mf]) {
      for (const r of [play(q, 0, false), play(q, 1, false), play(q, 0, true), play(q, 1, true)]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ba-ii', 'grammar:g-tari-shinai']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
      }
    }
  })

  it('slip: asking 田中先輩 gets a note, then only the two remaining options', () => {
    const reply = node(fm, 'reply')
    if (reply.type !== 'choice') throw new Error('reply')
    expect(reply.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'reply_again')
    if (again.type !== 'choice') throw new Error('reply_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('聞いてみます'))).toBe(false)
  })

  it('the target grammar is in the text', () => {
    expect(text(fm, 'buchou_answer')).toContain('三分ぐらい話せばいい')
    expect(text(fm, 'buchou_paper')).toContain('こもっていればいい')
    expect(text(fm, 'buchou_long')).toContain('長く話したりしなくていい')
    expect(text(fm, 'nakamura_tease')).toContain('泣いたりしないでね')
    expect(text(fm, 'tanaka_smile')).toContain('泣いたりしないように')
    const ask = node(fm, 'ask')
    if (ask.type !== 'choice') throw new Error('ask')
    expect(ask.options.map((o) => o.text.raw)).toEqual(['何を話せばいいですか。', 'どのくらい話せばいいですか。'])
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day93.yaml: the speech request 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day93.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day93-speech-ask', location: 'office', time: '昼' })
  })
})
