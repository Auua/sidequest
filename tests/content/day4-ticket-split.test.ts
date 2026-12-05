// Scripted playthrough of the real day4-ticket-split quest (content/quests/day4/ticket-split.yaml) with QuestRunner.
// Carry-over from earlier days: 分割 (day3-estimate), g-mae-ni (day2-leaving) and g-made-ni (day2-parcel,
// day3-estimate) are taught again here; the opening reads day3-ramen's `tanaka_treated` flag.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day4/ticket-split.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (treated = false): StoryState => ({
  day: 4,
  completedToday: [],
  taughtToday: [],
  flags: treated ? { tanaka_treated: true } : {},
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day4-ticket-split playthrough', () => {
  it('good path (treated yesterday): thanks for lunch, reports progress, explains the order with てから, flags the risk early', () => {
    const r = new QuestRunner(quest, fresh(true))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('ticket', () => r.advance())
    step('hello', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'tanaka' })
      r.advance()
    })
    step('thank_lunch', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('昨日はごちそうさまでした')).toEqual({ correct: true })
    })
    step('thank_reply', () => r.advance())
    step('ask_progress', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('午前中にテストを書きました')).toEqual({ correct: true })
    })
    step('progress_ok', () => r.advance())
    step('ask_order', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('関数を分けてから、呼び出し元を直します')).toEqual({ correct: true })
    })
    step('order_ok', () => r.advance())
    step('callers', () => r.advance())
    step('report', () => r.choose(0))
    step('report_ok', () => r.advance())
    step('ask_pr', () => expect(r.submit('テストが全部通ってから出します')).toEqual({ correct: true }))
    step('pr_ok', () => r.advance())
    step('weekend', () => r.advance())
    step('closing', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.relationships.tanaka).toBe(2)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:取りかかる',
        'word:分割', // carried over from day3-estimate
        'word:既存',
        'word:律儀',
        'word:進み具合',
        'word:寒波', // the day-4 news word
        'grammar:g-te-kara',
        'grammar:g-mae-ni', // carried over from day2-leaving
        'grammar:g-made-ni', // carried over from day2-parcel / day3-estimate
      ]),
    )
  })

  it('other path (not treated): the other order, the hidden risk, a date for the pull request', () => {
    const r = new QuestRunner(quest, fresh(false))
    r.advance() // arrive
    r.advance() // ticket
    r.advance() // hello
    expect(nodeOf(r)).toBe('ask_progress')
    expect(r.submit('てすとをかきおわりました')).toEqual({ correct: true }) // kana works
    r.advance() // progress_ok
    expect(r.submit('呼び出し元を直してから、関数を分けます')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('order_swap')
    r.advance()
    expect(nodeOf(r)).toBe('order_ok')
    r.advance()
    r.advance() // callers
    r.choose(2) // "it's fine, I'll manage": etiquette
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('report')
    r.choose(1)
    expect(nodeOf(r)).toBe('report_ok')
    r.advance()
    expect(r.submit('金曜日の午後に出します')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pr_time')
    r.advance()
    expect(nodeOf(r)).toBe('pr_ok')
    r.advance()
    r.advance() // weekend
    r.advance() // closing
    expect(r.view().kind).toBe('end')
    // tanaka: −1 (hiding the risk) +1 (reporting it)
    expect(r.state.relationships.tanaka ?? 0).toBe(0)
  })

  for (const id of ['thank_lunch', 'ask_progress', 'ask_order', 'ask_pr']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = new QuestRunner({ ...quest, start: id }, fresh(true))
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['thank_lunch', '田中さん、昨日はごちそうさまでした'],
    ['thank_lunch', '昨日はありがとうございました'],
    ['ask_progress', 'テストは追加済みです'],
    ['ask_progress', 'テストは書き終わりました。これから関数を分けます'],
    ['ask_order', 'まず関数を分けてから、呼び出し元を修正します'],
    ['ask_order', '関数を分割してから、呼び出し元を直します'],
    ['ask_order', '関数を分けて、それから呼び出し元を直します'],
    ['ask_pr', 'テストが通ってから出します'],
    ['ask_pr', 'はい、既存のテストを直してから出します'],
    ['ask_pr', 'テストが全部通ったら出します'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['thank_lunch', 'はい'],
    ['thank_lunch', 'ありがとう'],
    ['ask_progress', 'はい'],
    ['ask_order', 'はい'],
    ['ask_order', 'わかりました'],
    ['ask_pr', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the deadline lines agree with day3-estimate (everything by Friday, no fixed date for the split)', () => {
    const texts = Object.values(quest.nodes).flatMap((n) => (n.type === 'line' || n.type === 'input' ? [n.text.raw] : []))
    const all = texts.join('\n')
    expect(all).toContain('金曜日')
    expect(all).not.toContain('明日の夕方')
    expect(all).not.toContain('月曜日まで')
  })

  it('the report choice: the risk-hiding answer is the etiquette slip', () => {
    const c = quest.nodes.report
    if (c?.type !== 'choice') throw new Error('report is not a choice')
    expect(c.options[2]?.text.raw).toContain('大丈夫です')
    expect(c.options[2]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[1]?.etiquette).toBeUndefined()
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day4-ticket-split')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day4.yaml plays the ticket split at the office at noon, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day4.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day4-ticket-split', location: 'office', time: '昼' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
