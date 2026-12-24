// Scripted playthrough of the real day92-fiscal-year-end quest (content/quests/day92/fiscal-year-end.yaml) with QuestRunner.
// Day 92, 昼 at the office (Mon 1 Mar; all profiles): 部長's year-end deadlines (typed: 請求書です／三月十日です), the
// three-way call with 小林さん (typed: 四月から担当させていただきます。よろしくお願いいたします), and the secret 寄せ書き
// (writing big in the middle is the slip); に対して and ところが review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day92/fiscal-year-end.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 92,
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

function play(q: CompiledQuest, deadline: string, intro: string, where: number, pick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mail', 'tanaka_busy'])
  expect(r.submit('予定表です')).toEqual({ correct: false })
  expect(r.submit(deadline)).toEqual({ correct: true })
  walk(r, ['buchou_seikyu', 'tanaka_call', 'call_open', 'tanaka_intro'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(intro)).toEqual({ correct: true })
  walk(r, ['kobayashi_ok', 'tokoroga', 'kobayashi_memory', 'tanaka_thanks', 'kobayashi_bye', 'tanaka_soumu', 'nakamura_folder', 'card'])
  expect(nodeOf(r)).toBe('where')
  r.choose(where)
  if (where === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('where_again')
    r.choose(pick)
  }
  expect(nodeOf(r)).toBe('what')
  r.choose(pick)
  walk(r, ['nakamura_done', 'tanaka_back'])
  r.choose(pick)
  walk(r, ['tanaka_pretend', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day92-fiscal-year-end playthrough', () => {
  it('every path reaches the end and teaches に対して and ところが', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, '請求書です', '四月から担当させていただきます。よろしくお願いいたします', 0, 0),
        play(q, '三月十日です', 'はい、よろしくお願いいたします', 1, 1),
        play(q, '3月10日です', '四月から担当いたします', 2, 0),
      ]) {
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ni-taishite', 'grammar:g-tokoroga']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(18)
      }
    }
  })

  it('slip: writing big in the middle gets a note, then only the two remaining options', () => {
    const where = node(fm, 'where')
    if (where.type !== 'choice') throw new Error('where')
    expect(where.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'where_again')
    if (again.type !== 'choice') throw new Error('where_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('真ん中'))).toBe(false)
  })

  it('the review grammar and the deadlines are in the text', () => {
    expect(text(fm, 'buchou_seikyu')).toContain('納品に対する請求書')
    expect(text(fm, 'kobayashi_memory')).toContain('お願いに対しても')
    expect(text(fm, 'tokoroga')).toContain('ところが')
    expect(text(fm, 'mail')).toContain('請求書　三月十日（水）まで')
    expect(text(fm, 'mail')).toContain('三月二十六日（金）')
    expect(text(fm, 'tanaka_intro')).toContain('{player}も一緒です')
  })

  it('every accepted answer goes to its node', () => {
    for (const [id, next] of [
      ['deadline_q', 'buchou_seikyu'],
      ['intro_q', 'kobayashi_ok'],
    ] as const) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      expect(n.accept.length).toBeGreaterThan(0)
      for (const a of n.accept) {
        const r = start(fm, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each([
    ['deadline_q', '報告書です'],
    ['deadline_q', '三月十九日です'],
    ['deadline_q', 'はい'],
    ['intro_q', 'はい'],
    ['intro_q', 'そうです'],
    ['intro_q', '担当します'],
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

  it('day92.yaml: the year-end 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day92.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day92-fiscal-year-end', location: 'office', time: '昼' })
  })
})
