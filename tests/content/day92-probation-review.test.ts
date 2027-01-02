// Scripted playthrough of the real day92-probation-review quest (content/quests/day92/probation-review.yaml).
// Day 92, 夕方 at the office (Mon 1 Mar; all profiles): 鈴木さん's first-year review comment in written style
// (typed: まじめである; メモを取り、…; 積極的に質問するようになりました, with branches); a blanket negative 課題 is the
// slip; 的, 連用中止形 and である (new), に対して review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day92/probation-review.yaml', 'utf8')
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

function play(q: CompiledQuest, deAru: string, deAruNode: string, teki: string, tekiNode: string, pick: number, slip: boolean) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'buchou_ask', 'buchou_style', 'sample', 'think', 'form'])
  expect(r.submit('鈴木さんは、まじめです')).toEqual({ correct: false })
  expect(r.submit(deAru)).toEqual({ correct: true })
  if (deAruNode === 'da_note') walk(r, ['da_note'])
  expect(nodeOf(r)).toBe('renyou_q')
  expect(r.submit('毎日メモを取って、わからないことを質問する')).toEqual({ correct: false })
  expect(r.submit('毎日メモを取り、わからないことを質問する')).toEqual({ correct: true })
  walk(r, ['tanaka_peek'])
  expect(r.submit(teki)).toEqual({ correct: true })
  if (tekiNode === 'tanaka_plain') walk(r, ['tanaka_plain'])
  walk(r, ['tanaka_teki'])
  r.choose(pick)
  walk(r, ['tanaka_kadai'])
  if (slip) {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('kadai_again')
  }
  r.choose(pick % 2)
  walk(r, ['final', 'buchou_read'])
  r.choose(pick % 2)
  walk(r, ['buchou_end', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day92-probation-review playthrough', () => {
  it('every path reaches the end and teaches 的, 連用中止形 and である', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, '鈴木さんは、まじめである', 'renyou_q', '積極的に質問するようになりました', 'tanaka_teki', 0, false),
        play(q, '鈴木さんは、まじめだ', 'da_note', '自分から質問するようになりました', 'tanaka_plain', 1, true),
        play(q, 'まじめな新入社員である', 'renyou_q', '前より積極的になりました', 'tanaka_teki', 2, false),
      ]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-teki', 'grammar:g-renyou-chuushi', 'grammar:g-de-aru', 'grammar:g-ni-taishite']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(16)
      }
    }
  })

  it('slip: a blanket negative gets a note, then only the two remaining options', () => {
    const k = node(fm, 'kadai')
    if (k.type !== 'choice') throw new Error('kadai')
    expect(k.options.filter((o) => o.etiquette).length).toBe(1)
    const again = node(fm, 'kadai_again')
    if (again.type !== 'choice') throw new Error('kadai_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('ミスが多く'))).toBe(false)
  })

  it('written style is in the documents only; the speakers do not use である', () => {
    expect(text(fm, 'sample')).toContain('まじめな新入社員である')
    expect(text(fm, 'sample')).toContain('明るく、')
    expect(text(fm, 'sample')).toContain('取り組み、')
    expect(text(fm, 'sample')).toContain('積極的に')
    expect(text(fm, 'sample')).toContain('基本的な')
    expect(text(fm, 'final')).toContain('メモを取り、')
    expect(text(fm, 'final')).toContain('大切な存在である')
    expect(text(fm, 'form')).toContain('仕事に対する姿勢')
    for (const n of Object.values(fm.nodes)) {
      if (!('speaker' in n) || !n.speaker || !('text' in n) || !n.text) continue
      const t = n.text.raw.replace(/「[^」]*」/g, '')
      expect(t, n.text.raw).not.toMatch(/である/)
    }
  })

  it('every accepted answer goes to its node', () => {
    const cases: [string, string, number | null][] = [
      ['de_aru_q', 'renyou_q', null],
      ['de_aru_q', 'da_note', 0],
      ['renyou_q', 'tanaka_peek', null],
      ['teki_q', 'tanaka_teki', null],
      ['teki_q', 'tanaka_plain', 0],
    ]
    for (const [id, next, b] of cases) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      const list = b === null ? n.accept : (n.branches?.[b]?.accept ?? [])
      expect(list.length).toBeGreaterThan(0)
      for (const a of list) {
        const r = start(fm, id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each([
    ['de_aru_q', '鈴木さんは、まじめです'],
    ['de_aru_q', 'まじめ'],
    ['renyou_q', '毎日メモを取って、わからないことを質問する'],
    ['renyou_q', '毎日メモを取ります'],
    ['teki_q', '積極的'],
    ['teki_q', 'はい'],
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

  it('day92.yaml: the review 夕方 second, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day92.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day92-probation-review', location: 'office', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
