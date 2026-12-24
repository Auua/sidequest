// Scripted playthrough of the real day93-chirashi-shopping quest (content/quests/day93/chirashi-shopping.yaml).
// Day 93, 夕方 at 駅前のスーパー (Tue 2 Mar; all profiles): ちらし寿司 ingredients; the prawns are sold out (typed:
// エビはもうありませんか), a 店員 finds frozen ones (typed: ちらし寿司を作るために買いに来ました); pressing for fresh ones
// is the slip; ために, ようにしている and counters review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day93/chirashi-shopping.yaml', 'utf8')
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

function play(q: CompiledQuest, ask: string, use: string, pick: number, slip: boolean) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'memo', 'think', 'habit', 'basket', 'empty'])
  expect(r.submit('エビ')).toEqual({ correct: false })
  expect(r.submit(ask)).toEqual({ correct: true })
  walk(r, ['staff_sorry', 'staff_check', 'staff_back'])
  expect(r.submit('料理です')).toEqual({ correct: false })
  expect(r.submit(use)).toEqual({ correct: true })
  walk(r, ['staff_use'])
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('take_again')
  }
  r.choose(pick)
  walk(r, ['staff_bye', 'receipt', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day93-chirashi-shopping playthrough', () => {
  it('every path reaches the end and teaches ために, ようにしている and counters', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, 'すみません、エビはもうありませんか', 'ちらし寿司を作るために買いに来ました', 0, false),
        play(q, 'えびはどこですか', 'ちらし寿司に使います', 1, true),
        play(q, 'エビは売り切れですか', 'ひな祭りのちらし寿司です', 0, true),
      ]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-tame-ni', 'grammar:g-you-ni-shite-iru', 'grammar:g-counters']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(16)
      }
    }
  })

  it('slip: pressing for fresh prawns gets a note, then only the two remaining options', () => {
    const take = node(fm, 'take')
    if (take.type !== 'choice') throw new Error('take')
    expect(take.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'take_again')
    if (again.type !== 'choice') throw new Error('take_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('本当に'))).toBe(false)
  })

  it('the review grammar, the counters and the receipt are in the text', () => {
    expect(text(fm, 'think')).toContain('作るために')
    expect(text(fm, 'habit')).toContain('買うようにしている')
    expect(text(fm, 'staff_sorry')).toContain('仕入れるようにしている')
    expect(text(fm, 'habit')).toContain('二本')
    expect(text(fm, 'basket')).toContain('一パック')
    expect(text(fm, 'basket')).toContain('一袋')
    expect(text(fm, 'basket')).toContain('一本')
    expect(text(fm, 'receipt')).toContain('1,756円')
  })

  it('every accepted answer goes to its node', () => {
    for (const [id, next] of [
      ['ask_ebi', 'staff_sorry'],
      ['use_q', 'staff_use'],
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
    ['ask_ebi', 'エビ'],
    ['ask_ebi', 'エビをください'],
    ['use_q', '料理です'],
    ['use_q', '使います'],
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

  it('day93.yaml: the supermarket 夕方 second, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day93.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day93-chirashi-shopping', location: 'super', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
