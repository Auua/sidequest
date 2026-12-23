// Scripted playthrough of the real day38-nanakusa quest (content/quests/day38/nanakusa.yaml) with QuestRunner.
// Day 38, the 春の七草 set at the supermarket for tomorrow's 七草がゆ.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day38/nanakusa.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 38,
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
const lineText = (id: string) => {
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
describe('day38-nanakusa playthrough', () => {
  it('good path: the sign, the clerk, the recipe, one pack, home', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'pop', 'think'])
    expect(nodeOf(r)).toBe('ask')
    r.choose(0)
    walk(r, ['clerk_why', 'clerk_stomach', 'names'])
    expect(nodeOf(r)).toBe('cook_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('はい、作ってみます')).toEqual({ correct: true })
    walk(r, ['recipe'])
    expect(nodeOf(r)).toBe('how_many')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('一つください')).toEqual({ correct: true })
    walk(r, ['pay', 'home'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(10)
    expect(taught).toEqual(expect.arrayContaining(['word:春の七草', 'word:七草がゆ', 'word:無病息災', 'word:胃', 'word:刻む', 'grammar:g-tokubetsu-sonkeigo', 'grammar:g-te-kara']))
    expect(taught).not.toContain('word:炊く')   // first_time only
    expect(taught).not.toContain('word:隣')     // two_packs only
    expect(r.state.flags).toEqual({})
  })

  it('the first-time and two-pack branches rejoin', () => {
    const r = start('cook_q')
    expect(r.submit('作ったことがありません')).toEqual({ correct: true })
    walk(r, ['first_time'])
    expect(nodeOf(r)).toBe('recipe')
    expect(r.state.taughtToday).toContain('word:炊く')
    const t = start('how_many')
    expect(t.submit('二つください')).toEqual({ correct: true })
    walk(t, ['two_packs'])
    expect(nodeOf(t)).toBe('pay')
    expect(lineText('two_packs')).toContain('佐藤さん')
  })

  it('slip: only ねえ、これ何？ gets a note, then only the two polite openers', () => {
    const c = choiceOf('ask')
    const slip = c.options.findIndex((o) => o.etiquette)
    expect(c.options[slip]?.text.raw).toContain('ねえ')
    expect(c.options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('ask')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('ask_again')
    const a = choiceOf('ask_again')
    expect(a.options.length).toBe(2)
    for (const o of a.options) {
      expect(o.etiquette).toBeUndefined()
      expect(o.next).toBe('clerk_why')
      expect(o.text.raw).toContain('すみません')
    }
  })

  it('the sign is a document for tomorrow, 一月七日, with the price', () => {
    const n = quest.nodes.pop
    if (n?.type !== 'line') throw new Error('pop')
    expect(n.style).toBe('document')
    expect(lineText('pop')).toContain('一月七日')
    expect(lineText('pop')).toContain('三百九十八円')
    expect(lineText('clerk_why')).toContain('召し上がる')
    expect(inputOf('how_many').text.raw).toContain('なさいますか')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['cook_q', 'recipe'],
      ['how_many', 'pay'],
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
    ['cook_q', 'はい'],
    ['cook_q', 'いいえ'],
    ['cook_q', '食べます'],
    ['how_many', 'はい'],
    ['how_many', 'ください'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is compiled for every profile and has its slot after the kickoff, before the review on day 38', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day38-nanakusa')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day38.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids).toEqual(['day38-kickoff', 'day38-nanakusa', 'review'])
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day38-nanakusa')).toMatchObject({ location: 'super', time: '夕方' })
  })
})
