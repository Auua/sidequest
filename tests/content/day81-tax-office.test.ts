// Scripted playthrough of the real day81-tax-office quest (content/quests/day81/tax-office.yaml) with QuestRunner.
// Day 81, 昼 at the 税務署 (Thu 18 Feb; all profiles): her medical receipts (about ¥38,000) at the crowded help desk;
// typed: the errand and the ていただけませんか request; ためには／Vるには; under ¥100,000, so no claim this year.
// The slip is walking straight up to a desk.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day81/tax-office.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (): StoryState => ({
  day: 81,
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

function play(q: CompiledQuest, pick: number) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'crowd', 'sign'])
  r.choose(pick)
  walk(r, ['uketsuke'])
  expect(r.submit('税金を払いたいです')).toEqual({ correct: false })
  expect(r.submit('医療費控除について相談したいんですが')).toEqual({ correct: true })
  walk(r, ['ticket', 'called', 'staff_hi', 'think'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('はい。計算が合っているか、見ていただけませんか')).toEqual({ correct: true })
  walk(r, ['staff_sum', 'staff_rule', 'leaflet'])
  r.choose(pick)
  walk(r, ['staff_keep'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  return r
}

describe('day81-tax-office playthrough', () => {
  it('both option sets reach the end and teach ためには, Vるには and the request review', () => {
    for (const q of [fm, ff]) {
      for (const pick of [0, 1]) {
        const r = play(q, pick)
        expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-tame-ni-wa', 'grammar:g-ru-ni-wa', 'grammar:g-te-moraemasen-ka']))
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(20)
      }
    }
  })

  it('slip: going straight to a desk gets a note, then only the two remaining options', () => {
    const queue = node(fm, 'queue')
    if (queue.type !== 'choice') throw new Error('queue')
    expect(queue.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'queue')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('queue_again')
    const again = node(fm, 'queue_again')
    if (again.type !== 'choice') throw new Error('queue_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('直接'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('uketsuke')
  })

  it('the tax facts: about ¥38,000, over ¥100,000 needed, 確定申告, five years', () => {
    expect(text(fm, 'open')).toContain('約三万八千円')
    expect(text(fm, 'staff_sum')).toContain('三万八千円')
    expect(text(fm, 'staff_rule')).toContain('受けるためには')
    expect(text(fm, 'staff_rule')).toContain('十万円を超える')
    expect(text(fm, 'sign')).toContain('受けるには')
    expect(text(fm, 'leaflet')).toContain('受けるには、確定申告が必要')
    expect(text(fm, 'leaflet')).toContain('五年間')
    expect(text(fm, 'leaflet')).toContain('二百万円未満')
    expect(text(fm, 'think')).toContain('見ていただけない')
  })

  it('every accepted answer goes on', () => {
    for (const [id, next] of [['purpose_q', 'ticket'], ['check_q', 'staff_sum']] as const) {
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
    ['purpose_q', 'はい'],
    ['purpose_q', '住民票をください'],
    ['check_q', '見てくれる？'],
    ['check_q', '見てください'],
    ['check_q', '三万八千円です'],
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

  it('day81.yaml: the tax office (station, away zeimusho, 昼) first, then the office 夕方, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day81.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day81-tax-office', location: 'station', away: 'zeimusho', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day81-tanaka-quiet', location: 'office', time: '夕方' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
