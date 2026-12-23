// Scripted playthrough of the real day63-parents-hint quest (content/quests/day63/parents-hint.yaml) with QuestRunner.
// Day 63, 夕方 at 中央公園 (Sun 31 Jan, f-m only): ハルト's mother saw the 雪野 photos and wants to meet her;
// のようだ／のような／のように (雪のようです typed in you_q), と聞いた, ことになる review; parents_answer = yes | think;
// leaving the sweets bag by the bench is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day63/parents-hint.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 63,
  completedToday: [],
  taughtToday: [],
  flags: {},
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day63-parents-hint playthrough', () => {
  it('main path: 雪のようです, 会いたいって伝えて → parents_answer yes, the bag goes home', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['sunset', 'yume'])
    expect(r.submit('梅です')).toEqual({ correct: false })
    expect(r.submit('雪のようです')).toEqual({ correct: true })
    walk(r, ['snow_yes', 'photos'])
    r.choose(0)
    walk(r, ['mama_saw', 'surprise'])
    r.choose(0)
    walk(r, ['mother_like', 'kiita', 'when', 'nervous'])
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('私も会いたいって伝えて')).toEqual({ correct: true })
    walk(r, ['ans_yes', 'dusk'])
    r.choose(0)
    walk(r, ['station'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ parents_answer: 'yes' })
    expect(r.state.relationships).toEqual({ partner: 1 })
    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(18)
    expect(words.length).toBeLessThanOrEqual(25)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-no-you-da', 'grammar:g-to-kiita', 'grammar:g-koto-ni-natte-iru']))
  })

  it('少し考えさせて → ans_think: parents_answer think, no relationship change', () => {
    const r = start('answer_q')
    expect(r.submit('少し考えさせて')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ans_think')
    r.advance()
    expect(nodeOf(r)).toBe('dusk')
    expect(r.state.flags).toEqual({ parents_answer: 'think' })
    expect(r.state.relationships).toEqual({})
  })

  it('a plain 雪です → snow_plain, another white thing → other_noun, each said with 雪のように', () => {
    for (const [answer, next] of [
      ['雪です', 'snow_plain'],
      ['雲みたい', 'other_noun'],
      ['綿のようです', 'other_noun'],
    ] as const) {
      const r = start('you_q')
      expect(r.submit(answer)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe(next)
      expect(lineOf(next).text.raw).toContain('雪のように')
      r.advance()
      expect(nodeOf(r)).toBe('photos')
    }
  })

  it('the grammar lines: 夢のようだ, 友だちのような人, と、母さんから聞いた, ことになるかもしれない', () => {
    expect(lineOf('yume').text.raw).toContain('夢のようだ')
    expect(lineOf('mother_like').text.raw).toContain('友だちのような人')
    expect(lineOf('kiita').text.raw).toContain('と、母さんから聞いた')
    expect(lineOf('when').text.raw).toContain('ことになるかもしれない')
  })

  it('slip: leaving the bag by the bench gets a note, then only the two good options', () => {
    expect(choiceOf('trash').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('trash')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('trash_again')
    const again = choiceOf('trash_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('置いて'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('station')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['you_q', 'snow_yes'],
      ['answer_q', 'ans_yes'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['you_q', 'ゆきみたい', 'snow_yes'],
    ['you_q', 'まるで雪みたい', 'snow_yes'],
    ['you_q', '雪が積もってるみたい', 'snow_yes'],
    ['you_q', '雪に見える', 'snow_plain'],
    ['answer_q', '会いたいって言っといて', 'ans_yes'],
    ['answer_q', 'よろしくお伝えください', 'ans_yes'],
    ['answer_q', 'ちょっと時間をください', 'ans_think'],
    ['answer_q', 'ごめん、少し考えさせて', 'ans_think'],
  ])('%s accepts %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['you_q', '白いです'],
    ['you_q', '花みたい'],
    ['answer_q', 'いいよ'],
    ['answer_q', '会いたくない'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day63.yaml: the parents hint follows the plum walk, away at the park, 夕方', () => {
    const day = parseDayYaml(readFileSync('content/days/day63.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day63-parents-hint', location: 'station', away: 'park', time: '夕方' })
  })
})
