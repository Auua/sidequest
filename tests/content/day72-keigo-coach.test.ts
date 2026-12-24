// Scripted playthrough of the real day72-keigo-coach quest (content/quests/day72/keigo-coach.yaml) with QuestRunner.
// Day 72, 夜 at home (f-m, LINE): ハルト coaches her keigo for Saturday; 謙譲語 typed (おります, 伺います), に慣れる,
// ちゃう・とく・てる in his messages, させていただけないでしょうか review; the slip is deciding not to talk to his father.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day72/keigo-coach.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 72,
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

describe('day72-keigo-coach playthrough', () => {
  it('main path: three typed answers, partner +1, every target taught, no flags', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home', 'h_hi'])
    r.choose(0)
    walk(r, ['h_mama'])
    r.choose(0)
    walk(r, ['h_nareru', 'h_greet'])
    r.choose(0)
    walk(r, ['h_greet_ok'])
    expect(r.submit('システムの会社で働いております')).toEqual({ correct: true })
    walk(r, ['h_work_ok'])
    expect(r.submit('お手伝いさせていただけないでしょうか')).toEqual({ correct: true })
    walk(r, ['h_help'])
    expect(r.submit('また来るね')).toEqual({ correct: false })
    expect(r.submit('また伺います')).toEqual({ correct: true })
    walk(r, ['h_bye', 'h_dad'])
    r.choose(0)
    walk(r, ['h_dad_ok', 'h_time'])
    r.choose(1)
    walk(r, ['close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(words(r).length).toBeGreaterThanOrEqual(12)
    expect(words(r).length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-tokubetsu-kenjougo', 'grammar:g-ni-nareru', 'grammar:g-chau-toku-teru', 'grammar:g-sasete-moraemasen-ka']),
    )
  })

  it('plain polite answers branch to a gentle nudge towards おります／伺います', () => {
    let r = start(quest, 'work_q')
    expect(r.submit('システムの会社で働いています')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_work_plain')
    r.advance()
    expect(nodeOf(r)).toBe('help_q')
    r = start(quest, 'bye_q')
    expect(r.submit('また来ます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_bye_plain')
    r.advance()
    expect(nodeOf(r)).toBe('h_dad')
  })

  it('slip: avoiding his father gets a note, then only the two good options', () => {
    expect(choiceOf(quest, 'dad').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start(quest, 'dad')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('dad_again')
    const again = choiceOf(quest, 'dad_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('話さないように'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('h_dad_ok')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept(quest, [['work_q', 'h_work_ok'], ['help_q', 'h_help'], ['bye_q', 'h_bye']])
  })

  it.each([
    ['work_q', 'システムの会社で働いていらっしゃいます'],
    ['work_q', 'はい'],
    ['help_q', '手伝ってください'],
    ['bye_q', 'またいらっしゃいます'],
    ['bye_q', 'お邪魔しました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(quest, id).submit(answer)).toEqual({ correct: false })
  })

  it('ハルト\'s casual contractions', () => {
    expect(lineOf(quest, 'h_mama').text.raw).toContain('張り切っちゃってる')
    expect(lineOf(quest, 'h_nareru').text.raw).toContain('慣れてない')
    expect(lineOf(quest, 'h_help').text.raw).toContain('言われちゃう')
    expect(lineOf(quest, 'h_dad_ok').text.raw).toContain('言っとく')
    expect(lineOf(quest, 'h_time').text.raw).toContain('待ってる')
  })

  it('is f-m only, a LINE quest, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m'])
    expect(parsed.presentation).toBe('phone')
    minimums(quest)
  })

  it('day72.yaml: the LINE slot comes second, home 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day72.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day72-keigo-coach', location: 'home', time: '夜' })
  })
})
