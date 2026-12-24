// Scripted playthrough of the real day108-year-end-report quest (content/quests/day108/year-end-report.yaml) with QuestRunner.
// Day 108, 昼 at the office (Wed 17 Mar; all profiles): she finishes the 年度末報告書 for 大川商事 — typed 結果
// (テストを重ねた結果、障害はゼロだった), を中心に (予約一覧の画面を中心に改善した; 予約画面 branches) and 可能性がある
// (かもしれない branches); blaming the client in the reflection is the slip; に対して and たほうがいい review; 部長 reads it.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day108/year-end-report.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 108,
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

type Path = { chuushin: string; other: boolean; kanousei: string; note: boolean; kadai: number; reply: number }

function play(q: CompiledQuest, p: Path) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'memo', 'draft', 'notebook'])
  expect(nodeOf(r)).toBe('kekka_q')
  expect(r.submit('障害はゼロだった')).toEqual({ correct: false })
  expect(r.submit('テストを重ねた結果、障害はゼロだった')).toEqual({ correct: true })
  walk(r, ['kekka_ok', 'suzuki'])
  expect(r.submit(p.chuushin)).toEqual({ correct: true })
  if (p.other) walk(r, ['chuushin_other'])
  walk(r, ['chuushin_ok', 'kanousei_memory'])
  expect(r.submit(p.kanousei)).toEqual({ correct: true })
  if (p.note) walk(r, ['kanousei_note'])
  walk(r, ['kanousei_ok'])
  expect(nodeOf(r)).toBe('kadai')
  r.choose(p.kadai)
  if (p.kadai === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('kadai_again')
    r.choose(0)
  }
  walk(r, ['to_buchou', 'buchou_read'])
  r.choose(p.reply)
  walk(r, ['buchou_kanousei', 'buchou_end', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day108-year-end-report playthrough', () => {
  it('every path reaches the end and teaches 結果, を中心に and 可能性がある', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, { chuushin: '予約一覧の画面を中心に改善した', other: false, kanousei: '四月から、利用者が増える可能性がある', note: false, kadai: 0, reply: 0 }),
        play(q, { chuushin: '予約画面を中心に改善した', other: true, kanousei: '利用者が増えるかもしれない', note: true, kadai: 2, reply: 1 }),
        play(q, { chuushin: '予約一覧を中心として改善した', other: false, kanousei: '4月から利用者が増える可能性もある', note: false, kadai: 1, reply: 0 }),
      ]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-kekka', 'grammar:g-wo-chuushin-ni', 'grammar:g-kanousei', 'grammar:g-ni-taishite', 'grammar:g-ta-hou-ga-ii']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: blaming the client gets a note, then only the two remaining options', () => {
    const kadai = node(fm, 'kadai')
    if (kadai.type !== 'choice') throw new Error('kadai')
    expect(kadai.options.filter((o) => o.etiquette).length).toBe(1)
    expect(kadai.options[2]?.etiquette).toBeTruthy()
    const again = node(fm, 'kadai_again')
    if (again.type !== 'choice') throw new Error('kadai_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('教えていただければ'))).toBe(false)
  })

  it('the targets and the report facts are in the text', () => {
    expect(text(fm, 'kekka_ok')).toContain('テストを三回重ねた結果、納品後の障害はゼロだった')
    expect(text(fm, 'chuushin_ok')).toContain('予約一覧の画面を中心に改善した')
    expect(text(fm, 'chuushin_ok')).toContain('声に対して')
    expect(text(fm, 'kanousei_ok')).toContain('利用者が増える可能性がある')
    expect(text(fm, 'buchou_kanousei')).toContain('可能性があるなら')
    expect(text(fm, 'buchou_kanousei')).toContain('聞いてみたほうがいい')
    expect(text(fm, 'memo')).toContain('入れたほうがいい')
    expect(text(fm, 'draft')).toContain('二月二十六日に納品した')
    expect(text(fm, 'draft')).toContain('変更に対しても')
    expect(text(fm, 'buchou_end')).toContain('締め切りは二十六日')
  })

  it('every accepted answer goes to its node', () => {
    for (const [id, nexts] of [
      ['kekka_q', ['kekka_ok']],
      ['chuushin_q', ['chuushin_ok', 'chuushin_other']],
      ['kanousei_q', ['kanousei_ok', 'kanousei_note']],
    ] as const) {
      const n = node(fm, id)
      if (n.type !== 'input') throw new Error(id)
      const lists: [string, { raw: string }[]][] = [[n.next, n.accept]]
      for (const b of n.branches ?? []) lists.push([b.next, b.accept])
      expect(lists.map(([next]) => next)).toEqual([...nexts])
      for (const [next, list] of lists) {
        for (const a of list) {
          const r = start(fm, id)
          expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
          expect(nodeOf(r), a.raw).toBe(next)
        }
      }
    }
  })

  it.each([
    ['kekka_q', 'テストを重ねたので、障害はゼロだった'],
    ['kekka_q', 'はい'],
    ['chuushin_q', '予約一覧の画面を改善した'],
    ['chuushin_q', 'はい'],
    ['kanousei_q', '可能性がある'],
    ['kanousei_q', '利用者が減る可能性がある'],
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

  it('day108.yaml: the report at 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day108.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day108-year-end-report', location: 'office', time: '昼' })
  })
})
