// Scripted playthrough of the real day88-handover quest (content/quests/day88/handover.yaml) with QuestRunner.
// Day 88, 昼 at the office (Thu 25 Feb; all profiles): 田中先輩 hands over the half-written 運用マニュアル, the server
// notes and the 大川商事 窓口 (typed: まだ読みかけです, three branches; 私に聞いてください, 田中さん branches); she starts to
// say something and stops (pressing her is the slip); かける／かけの／かけだ, ことになる and てある review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day88/handover.yaml', 'utf8')
let fm: CompiledQuest
let mf: CompiledQuest
const fresh = (): StoryState => ({
  day: 88,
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

function play(q: CompiledQuest, read: string, readNode: string, pick: number, answer: string, answerNode: string) {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'tanaka_start', 'manual', 'tanaka_kake'])
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(read)).toEqual({ correct: true })
  walk(r, [readNode, 'memo', 'tanaka_memo', 'client'])
  r.choose(pick)
  walk(r, ['tanaka_trust', 'tanaka_iikake'])
  r.choose(pick)
  walk(r, ['tanaka_smile'])
  expect(r.submit('私')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [answerNode, 'tanaka_kake2', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  expect(r.state.relationships).toEqual({})
  return r
}

describe('day88-handover playthrough', () => {
  it('every read_q and suzuki_q path reaches the end and teaches かける, ことになる and てある', () => {
    for (const q of [fm, mf]) {
      for (const r of [
        play(q, 'まだ読みかけです', 'tanaka_read', 0, '私に聞いてください', 'suzuki_relief'),
        play(q, 'まだです', 'tanaka_later', 1, '田中さんに聞いてください', 'tanaka_ask_me'),
        play(q, '全部読みました', 'tanaka_done', 0, '四月からは私が担当することになりました', 'suzuki_relief'),
      ]) {
        expect(r.state.taughtToday).toEqual(
          expect.arrayContaining(['grammar:g-kakeru', 'grammar:g-koto-ni-natte-iru', 'grammar:g-te-aru']),
        )
        expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
      }
    }
  })

  it('slip: pressing her to finish gets a note, then only the two remaining options', () => {
    const stop = node(fm, 'stop')
    if (stop.type !== 'choice') throw new Error('stop')
    expect(stop.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(fm, 'stop')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('stop_again')
    const again = node(fm, 'stop_again')
    if (again.type !== 'choice') throw new Error('stop_again')
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.text.raw.includes('最後まで'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('tanaka_smile')
  })

  it('the target grammar is in the text', () => {
    expect(text(fm, 'manual')).toContain('書きかけ')
    expect(text(fm, 'tanaka_kake')).toContain('書きかけなの')
    expect(text(fm, 'tanaka_read')).toContain('読みかけ')
    expect(text(fm, 'stop')).toContain('言いかけて、やめた')
    expect(text(fm, 'tanaka_kake2')).toContain('書きかけのまま')
    expect(text(fm, 'client')).toContain('担当することになる')
    expect(text(fm, 'memo')).toContain('貼ってある')
    expect(text(fm, 'tanaka_memo')).toContain('入れてある')
  })

  it('every accepted answer goes to its node', () => {
    const cases: [string, string, number | null][] = [
      ['read_q', 'tanaka_read', null],
      ['read_q', 'tanaka_later', 0],
      ['read_q', 'tanaka_done', 1],
      ['suzuki_q', 'suzuki_relief', null],
      ['suzuki_q', 'tanaka_ask_me', 0],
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
    ['read_q', 'はい'],
    ['read_q', '読みます'],
    ['suzuki_q', '私'],
    ['suzuki_q', '部長に聞いてください'],
  ])('%s rejects %s', (id, a) => {
    expect(start(fm, id).submit(a)).toEqual({ correct: false })
  })

  it('the English hint follows the player gender', () => {
    const en = (q: CompiledQuest) => {
      const n = node(q, 'tanaka_ask_me')
      return 'hints' in n ? n.hints.en : ''
    }
    expect(en(fm)).toContain('ask her')
    expect(en(mf)).toContain('ask him')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day88.yaml: the handover 昼 first', () => {
    const day = parseDayYaml(readFileSync('content/days/day88.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day88-handover', location: 'office', time: '昼' })
  })
})
