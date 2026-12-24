// Scripted playthrough of the real day71-change-request quest (content/quests/day71/change-request.yaml) with QuestRunner.
// Day 71, office 昼 (Mon 8 Feb, all profiles): 小林さん's change request (三十分 rows, 当日キャンセル mark); に対して,
// 代わりに; the slip is promising both by tomorrow before checking in-house.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day71/change-request.yaml', 'utf8')
let quest: CompiledQuest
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
  quest = await compileFixture(SRC, 'f-f')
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

describe('day71-change-request playthrough', () => {
  it('main path: report and callback typed, every target taught, no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'mail_1', 'mail_2', 'mail_3', 'think', 'call'])
    r.choose(0)
    walk(r, ['why'])
    r.choose(0)
    walk(r, ['hang_up'])
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('一時間ごとの代わりに三十分ごとに表示してほしいそうです')).toEqual({ correct: true })
    walk(r, ['bucho_react', 'tanaka_size', 'suzuki_take'])
    r.choose(1)
    walk(r, ['bucho_schedule', 'suzuki_plan'])
    r.choose(1)
    expect(r.submit('間に合いません')).toEqual({ correct: false })
    expect(r.submit('二つとも、二十六日の納品に間に合います')).toEqual({ correct: true })
    walk(r, ['kobayashi_thanks', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(words(r).length).toBeGreaterThanOrEqual(15)
    expect(words(r).length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-ni-taishite', 'grammar:g-kawari-ni']))
  })

  it('slip: promising both by tomorrow gets a note, then only the two good options', () => {
    expect(choiceOf(quest, 'promise').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(quest, 'promise')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('promise_again')
    const again = choiceOf(quest, 'promise_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('明日まで'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('hang_up')
  })

  it('the grammar lines', () => {
    expect(lineOf(quest, 'mail_2').text.raw).toContain('三十分ごとなのに対して')
    expect(lineOf(quest, 'mail_2').text.raw).toContain('一時間ごとの代わりに')
    expect(lineOf(quest, 'mail_3').text.raw).toContain('お客様に対して')
    expect(lineOf(quest, 'think').text.raw).toContain('一時間に対して枠が二つ')
    expect(lineOf(quest, 'bucho_react').text.raw).toContain('お客様に対する')
    expect(lineOf(quest, 'tanaka_size').text.raw).toContain('作る代わりに')
    expect(lineOf(quest, 'suzuki_plan').text.raw).toContain('残業する代わりに')
    expect(lineOf(quest, 'bucho_schedule').text.raw).toContain('二十四日')
    expect(lineOf(quest, 'bucho_schedule').text.raw).toContain('二十六日')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept(quest, [['report_q', 'bucho_react'], ['callback', 'kobayashi_thanks']])
  })

  it.each([
    ['report_q', '30分ごとに表示してほしいそうです'],
    ['report_q', '当日キャンセルに印をつけてほしいそうです'],
    ['callback', '26日の納品に間に合います'],
    ['callback', '両方とも対応できます'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(quest, id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['report_q', '一時間ごとに表示してほしいそうです'],
    ['report_q', '三十分です'],
    ['callback', '二十七日に納品します'],
    ['callback', 'できません'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(quest, id).submit(answer)).toEqual({ correct: false })
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    minimums(quest)
  })

  it('day71.yaml: the office quest comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day71.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day71-change-request', location: 'office', time: '昼' })
  })
})
