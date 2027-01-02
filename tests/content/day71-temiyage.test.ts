// Scripted playthrough of the real day71-temiyage quest (content/quests/day71/temiyage.yaml) with QuestRunner.
// Day 71, 夕方 at 駅前のデパート (all profiles): the 手土産 per temiyage (unset → どら焼き) and のし 「御挨拶」; f-m for
// ハルト's parents on Saturday, others reserved for 大川商事 on the 24th; お〜する review; the slip is the 一万円 box.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day71/temiyage.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 71,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = (q: CompiledQuest) => {
  const nodes = Object.values(q.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const everyAccept = (q: CompiledQuest, pairs: [string, string][]) => {
  for (const [id, next] of pairs) {
    const node = inputOf(q, id)
    const lists: [readonly { raw: string; readingNorm: string }[], string][] = [[node.accept, next], ...(node.branches ?? []).map((b) => [b.accept, b.next] as [typeof b.accept, string])]
    for (const [list, to] of lists)
      for (const a of list)
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(q, id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(to)
        }
  }
}
const words = (r: QuestRunner) => r.state.taughtToday.filter((t) => t.startsWith('word:'))

const run = (q: CompiledQuest, flags: Record<string, string>, when: string, counter: string) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['arrive', counter])
  r.choose(0)
  expect(r.submit(when)).toEqual({ correct: true })
  walk(r, ['when_ok'])
  r.choose(0)
  expect(r.submit('御挨拶でお願いします')).toEqual({ correct: true })
  walk(r, ['noshi_ok', 'name', 'name_write'])
  r.choose(1)
  walk(r, ['bag_note', 'wrap', 'finish'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day71-temiyage playthrough', () => {
  it.each([
    [{ temiyage: 'wagashi' }, 'c_wagashi'],
    [{ temiyage: 'fruit' }, 'c_fruit'],
    [{ temiyage: 'local' }, 'c_local'],
    [{}, 'c_wagashi'],
  ])('f-m with %o: the %s counter, Saturday, 御挨拶; no flags set', (flags, counter) => {
    const r = run(quest, flags, '土曜日です', counter)
    expect(r.state.flags).toEqual(flags)
    expect(words(r).length).toBeGreaterThanOrEqual(10)
    expect(words(r).length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-o-suru']))
  })

  it('other profiles: the 24th, reserved for the 23rd, the company name', () => {
    run(other, { temiyage: 'fruit' }, '二十四日です', 'c_fruit')
    expect(lineOf(other, 'arrive').text.raw).toContain('大川商事')
    expect(lineOf(other, 'when_ok').text.raw).toContain('二十三日')
    expect(lineOf(other, 'name_write').text.raw).toContain('青葉システム')
    expect(start(other, 'when_q').submit('土曜日です')).toEqual({ correct: false })
    expect(lineOf(quest, 'arrive').text.raw).toContain('ハルトのご両親')
    expect(start(quest, 'when_q').submit('二十四日です')).toEqual({ correct: false })
  })

  it('local: the bakery\'s baked sweets at the デパート\'s local corner', () => {
    expect(lineOf(quest, 'c_local').text.raw).toContain('駅前のパン屋さんの焼き菓子')
  })

  it('slip: the 一万円 assortment gets a note, then only the two boxes', () => {
    expect(choiceOf(quest, 'size').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(quest, 'size')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('size_again')
    const again = choiceOf(quest, 'size_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('一万円'))).toBe(false)
  })

  it('asking what のし is, and leaving the wording to the staff', () => {
    const r = start(quest, 'noshi_offer')
    r.choose(1)
    walk(r, ['noshi_what'])
    expect(r.submit('お任せします')).toEqual({ correct: true })
    walk(r, ['noshi_omakase', 'name'])
  })

  it('every accepted answer, in kanji and in kana, goes on (both profiles)', () => {
    for (const q of [quest, other]) everyAccept(q, [['when_q', 'when_ok'], ['noshi_q', 'noshi_ok']])
  })

  it.each([['御礼でお願いします'], ['はい'], ['名前だけでお願いします']])('noshi_q rejects %s', (answer) => {
    expect(start(quest, 'noshi_q').submit(answer)).toEqual({ correct: false })
  })

  it('お〜する in the staff lines', () => {
    expect(lineOf(quest, 'c_wagashi').text.raw).toContain('お配り')
    expect(choiceOf(quest, 'noshi_offer').text?.raw).toContain('おかけしましょうか')
    expect(lineOf(quest, 'noshi_ok').text.raw).toContain('お作りいたします')
    expect(lineOf(quest, 'wrap').text.raw).toContain('お包みいたします')
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums(quest)
    minimums(other)
  })

  it('day71.yaml: the デパート slot comes second, 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day71.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day71-temiyage', location: 'station', away: 'depato', time: '夕方' })
  })
})
