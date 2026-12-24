// Scripted playthrough of the real day64-parents-line quest (content/quests/day64/parents-line.yaml) with QuestRunner.
// Day 64, home 夜 (Mon 1 Feb, f-m only, LINE): ハルト's mother invites her for lunch on a Saturday in February;
// reads parents_answer (yes | think, unset → think) and sets it to yes; ないといけない typed in worry_q; the slip is
// coming empty-handed.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day64/parents-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 64,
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

describe('day64-parents-line playthrough', () => {
  it('main path (parents_answer yes): 手土産を考えないといけない, parents_answer stays yes, partner +1', () => {
    const r = new QuestRunner(quest, fresh({ parents_answer: 'yes' }))
    walk(r, ['home', 'h_hi'])
    r.choose(0)
    walk(r, ['h_mama_yes', 'h_invite'])
    r.choose(0)
    walk(r, ['h_glad', 'many'])
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('手土産を考えないといけない')).toEqual({ correct: true })
    walk(r, ['h_temiyage'])
    r.choose(0)
    walk(r, ['h_normal', 'list', 'h_night', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ parents_answer: 'yes' })
    expect(r.state.relationships).toEqual({ partner: 1 })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(12)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toContain('grammar:g-nai-to-ikenai')
  })

  it('parents_answer think or unset → h_mama_think; agreeing sets parents_answer yes', () => {
    for (const flags of [{ parents_answer: 'think' }, {}] as Record<string, string>[]) {
      const r = new QuestRunner({ ...quest, start: 'h_hi' }, fresh(flags))
      r.advance()
      r.choose(1)
      expect(nodeOf(r)).toBe('h_mama_think')
      r.advance()
      expect(nodeOf(r)).toBe('h_invite')
      r.advance()
      r.choose(1)
      expect(nodeOf(r)).toBe('h_glad')
      expect(r.state.flags).toEqual({ parents_answer: 'yes' })
    }
  })

  it('a worry without ないと → worry_plain, nothing → worry_none, each said with ないといけない', () => {
    for (const [answer, next] of [
      ['何を着ていけばいいか分からない', 'worry_plain'],
      ['すごく緊張する', 'worry_plain'],
      ['特にない', 'worry_none'],
    ] as const) {
      const r = start('worry_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe(next)
      expect(lineOf(next).text.raw).toContain('ないといけな')
      r.advance()
      expect(nodeOf(r)).toBe('h_temiyage')
    }
  })

  it('slip: coming empty-handed gets a note, then only the two good options', () => {
    expect(choiceOf('temiyage').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('temiyage')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('temiyage_again')
    const again = choiceOf('temiyage_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('手ぶら'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('h_normal')
  })

  it('the grammar lines', () => {
    expect(lineOf('many').text.raw).toContain('考えないといけない')
    expect(lineOf('list').text.raw).toContain('服を決めないといけない')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    everyAccept([['worry_q', 'h_temiyage']])
  })

  it.each([
    ['手土産を考えなきゃ', 'h_temiyage'],
    ['服を決めないと', 'h_temiyage'],
    ['手土産を考えなければならない', 'h_temiyage'],
    ['敬語が心配', 'worry_plain'],
    ['ううん、大丈夫', 'worry_none'],
  ])('worry_q accepts %s', (answer, next) => {
    const r = start('worry_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([['うん'], ['手土産を考える'], ['行きたくない']])('worry_q rejects %s', (answer) => {
    expect(start('worry_q').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, on the phone, and meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    minimums()
  })

  it('day64.yaml: the LINE follows the office quest, home 夜', () => {
    const day = parseDayYaml(readFileSync('content/days/day64.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day64-parents-line', location: 'home', time: '夜' })
  })
})
