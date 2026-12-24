// Scripted playthrough of the real day65-office-fridge quest (content/quests/day65/office-fridge.yaml) with QuestRunner.
// Day 65, office 昼 (Tue 2 Feb, all profiles): clearing the shared fridge; Nの (鈴木さんのです typed in yog_q,
// 私のじゃありません in tea_q); the slip is throwing out the unnamed milk. No 恵方巻 today (story ruling 3).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day65/office-fridge.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 65,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Record<string, string> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const minimums = () => {
  const nodes = Object.values(quest.nodes)
  expect(nodes.length).toBeGreaterThanOrEqual(12)
  expect(nodes.length).toBeLessThanOrEqual(30)
  for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
}
const everyAccept = (pairs: [string, string][]) => {
  for (const [id, next] of pairs) {
    for (const a of inputOf(id).accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
  }
}

describe('day65-office-fridge playthrough', () => {
  it('main path: 鈴木さんのです, ask 部長, 私のじゃありません', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mail', 'tanaka_go', 'fridge'])
    expect(r.submit('私のです')).toEqual({ correct: false })
    expect(r.submit('鈴木さんのです')).toEqual({ correct: true })
    walk(r, ['yog_ok', 'suzuki_in'])
    r.choose(0)
    walk(r, ['bucho_milk', 'pen'])
    expect(r.submit('いいえ')).toEqual({ correct: false })
    expect(r.submit('いいえ、私のじゃありません')).toEqual({ correct: true })
    walk(r, ['tea_ok', 'nakamura', 'cake'])
    r.choose(0)
    walk(r, ['tanaka_end', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toContain('grammar:g-no-mono')
  })

  it('鈴木さんのヨーグルトです → yog_plain, いいえ、違います → tea_plain, each said with Nの', () => {
    for (const [id, answer, next, after, says] of [
      ['yog_q', '鈴木さんのヨーグルトです', 'yog_plain', 'suzuki_in', '鈴木さんの。'],
      ['yog_q', '鈴木さんです', 'yog_plain', 'suzuki_in', '鈴木さんの。'],
      ['tea_q', 'いいえ、違います', 'tea_plain', 'nakamura', 'さんのじゃない'],
    ] as const) {
      const r = start(id)
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe(next)
      expect(lineOf(next).text.raw).toContain(says)
      r.advance()
      expect(nodeOf(r)).toBe(after)
    }
  })

  it('slip: throwing out the milk gets a note, then only the two good options', () => {
    expect(choiceOf('milk').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('milk')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('milk_again')
    const again = choiceOf('milk_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('捨て'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('bucho_milk')
  })

  it('the Nの lines: 誰のですか, 私のだ, 私のです; no 恵方巻 anywhere', () => {
    expect(lineOf('suzuki_in').text.raw).toContain('誰のですか')
    expect(lineOf('bucho_milk').text.raw).toContain('私のだ')
    expect(lineOf('nakamura').text.raw).toContain('私のです')
    expect(SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')).not.toContain('恵方巻')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept([
      ['yog_q', 'yog_ok'],
      ['tea_q', 'tea_ok'],
    ])
  })

  it.each([
    ['yog_q', '鈴木さんのだと思います', 'yog_ok'],
    ['yog_q', 'あ、鈴木さんのですね', 'yog_ok'],
    ['tea_q', '私のじゃないです', 'tea_ok'],
    ['tea_q', 'いえ、私のではありません', 'tea_ok'],
    ['tea_q', '今日は何も入れていません', 'tea_plain'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['yog_q', '田中さんのです'],
    ['yog_q', 'ヨーグルトです'],
    ['tea_q', 'はい、私のです'],
    ['tea_q', '私じゃありません'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums()
  })

  it('day65.yaml: the fridge comes first, office 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day65.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day65-office-fridge', location: 'office', time: '昼' })
  })
})
