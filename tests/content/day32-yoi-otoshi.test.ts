// Scripted playthrough of the real day32-yoi-otoshi quest (content/quests/day32/yoi-otoshi.yaml) with QuestRunner.
// Day 32, 大晦日 at about 十一時半 (f-m): LINE with ハルト. 年越しそば、食べた？ (typed), そっちは寒い？ (typed), the gloves
// (the slip: 結構高かった), あっという間だったなあ, 会いたいなあ, and the year-end goodbye (typed 良いお年を; あけましておめでとう
// before midnight branches to too_early and back).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day32/yoi-otoshi.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 32,
  completedToday: [],
  taughtToday: [],
  flags,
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
const lineText = (id: string): string => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day32-yoi-otoshi playthrough', () => {
  it('main path: every node to the end, teach words and g-naa', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open'])
    expect(nodeOf(r)).toBe('h_soba')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('まだ食べてない')).toEqual({ correct: false })
    expect(r.submit('うん、食べたよ')).toEqual({ correct: true })
    walk(r, ['h_jikka'])
    expect(nodeOf(r)).toBe('h_cold')
    expect(r.submit('寒くない')).toEqual({ correct: false })
    expect(r.submit('すごく寒い')).toEqual({ correct: true })
    walk(r, ['h_gloves'])
    expect(nodeOf(r)).toBe('gloves_reply')
    r.choose(1)
    walk(r, ['h_year'])
    expect(nodeOf(r)).toBe('feel')
    r.choose(1)
    walk(r, ['h_miss', 'h_sleep'])
    expect(nodeOf(r)).toBe('bye_q')
    expect(r.submit('おやすみ')).toEqual({ correct: false })
    expect(r.submit('良いお年を。来年もよろしくね')).toEqual({ correct: true })
    walk(r, ['h_bye', 'sticker'])
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(15)
    expect(words.length).toBeLessThanOrEqual(22)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-naa', 'grammar:g-nagara']))
    expect(r.state.flags).toEqual({})
  })

  it('あけましておめでとう before midnight branches to too_early, then back to bye_q', () => {
    const r = start('bye_q')
    expect(r.submit('あけましておめでとう')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('too_early')
    expect(lineText('too_early')).toContain('零時')
    r.advance()
    expect(nodeOf(r)).toBe('bye_q')
    expect(r.submit('いいお年を')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('h_bye')
  })

  it('slip: 結構高かった gets a note, then only the two warm replies', () => {
    const r = start('gloves_reply')
    expect(choiceOf('gloves_reply').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('gloves_again')
    const again = choiceOf('gloves_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('高かった'))).toBe(false)
    r.choose(0)
    expect(nodeOf(r)).toBe('h_year')
  })

  it('Sなあ in ハルト\'s lines and in both of her feel options', () => {
    for (const id of ['h_jikka', 'h_gloves', 'h_year', 'h_miss']) expect(lineText(id), id).toContain('なあ')
    for (const o of choiceOf('feel').options) expect(o.text.raw).toContain('なあ')
    for (const i of [0, 1]) {
      const r = start('feel')
      r.choose(i)
      expect(nodeOf(r)).toBe('h_miss')
    }
    const r = start('gloves_reply')
    r.choose(0)
    expect(nodeOf(r)).toBe('h_year')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['h_soba', 'h_jikka'],
      ['h_cold', 'h_gloves'],
      ['bye_q', 'h_bye'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
    for (const a of inputOf('bye_q').branches?.[0]?.accept ?? []) {
      const r = start('bye_q')
      expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
      expect(nodeOf(r), a.raw).toBe('too_early')
    }
  })

  it.each([
    ['h_soba', 'もう食べた'],
    ['h_soba', '食べた。おいしかった'],
    ['h_cold', 'うん、寒い'],
    ['h_cold', '息が白い'],
    ['bye_q', 'じゃあ、良いお年を'],
    ['bye_q', '来年もよろしく'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['h_soba', 'まだ'],
    ['h_cold', 'うん'],
    ['h_cold', '暖かい'],
    ['bye_q', 'うん'],
    ['bye_q', 'またね'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, a phone scene, and meets the authoring minimums', () => {
    expect(quest.presentation).toBe('phone')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day32.yaml: toshikoshi, then yoi-otoshi (away jikka, 夜), then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day32.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day32-toshikoshi', location: 'away', away: 'jikka', time: '夜' },
      { quest: 'day32-yoi-otoshi', location: 'away', away: 'jikka', time: '夜' },
      { review: true, location: 'away', time: '夜' },
    ])
  })
})
