// Scripted playthrough of the real day4-konbini-oden quest (content/quests/day4/konbini-oden.yaml) with QuestRunner.
// Carry-over from earlier days: 温める, ポイントカード, 袋, 利用 (day1-konbini), 並ぶ (day1-konbini), 寒波
// (day4-ticket-split, the day-4 news) and g-counters (day1-super: 一つずつ) are taught again here. The small talk
// reads day1-line's `weekend_busy` and `aquarium_date` flags (→ the weekend aquarium thought).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day4/konbini-oden.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 4,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 120000)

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

describe('day4-konbini-oden playthrough', () => {
  it('aquarium path: hot drink, oden order, からし, 寒くなりましたね, the news, a short reply, a bag for the soup', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('chill', () => r.advance())
    step('enter', () => r.advance())
    step('drink', () => r.choose(0))
    step('point_card', () => r.choose(0))
    step('oden_call', () => r.advance())
    step('sign', () => r.advance())
    step('order', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('大根と卵をください')).toEqual({ correct: true })
    })
    step('karashi', () => expect(r.submit('お願いします')).toEqual({ correct: true }))
    step('small_talk', () => {
      expect(r.view()).toMatchObject({ kind: 'input', speaker: '店員' })
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('そうですね')).toEqual({ correct: false })
      expect(r.submit('そうですね、急に寒くなりましたね')).toEqual({ correct: true })
    })
    step('news', () => r.advance())
    step('date_thought', () => r.advance())
    step('queue', () => r.choose(0))
    step('bag', () => expect(r.submit('はい、お願いします')).toEqual({ correct: true }))
    step('bag_yes', () => r.advance())
    step('pay', () => r.choose(0))
    step('bye', () => r.advance())
    step('outside', () => r.advance())
    step('home', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:おでん',
        'word:大根',
        'word:牛すじ',
        'word:カラシ',
        'word:真っ暗',
        'word:格好',
        'word:温める', // carried over from day1-konbini
        'word:ポイントカード', // carried over from day1-konbini
        'word:袋', // carried over from day1-konbini
        'word:並ぶ', // carried over from day1-konbini
        'word:卵', // carried over from day1-super
        'word:寒波', // carried over from day4-ticket-split (the day-4 news)
        'grammar:g-naru',
        'grammar:g-counters', // carried over from day1-super
      ]),
    )
  })

  it('other path (no aquarium flag): 寒いですね branch, no カラシ, the long story is the slip, no bag', () => {
    const r = new QuestRunner(quest, fresh())
    for (let i = 0; i < 3; i++) r.advance() // arrive, chill, enter
    r.choose(2) // drink: cocoa
    r.choose(1) // point card
    r.advance() // oden_call
    r.advance() // sign
    expect(r.submit('だいこんとたまごをひとつずつください')).toEqual({ correct: true }) // kana works
    expect(r.submit('大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('karashi_no')
    r.advance()
    expect(r.submit('本当に寒いですね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('samui')
    r.advance()
    expect(nodeOf(r)).toBe('news')
    r.advance()
    expect(nodeOf(r)).toBe('queue') // no aquarium thought
    r.choose(2) // the long story: etiquette
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('queue_again') // shown once
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('bag')
    expect(r.submit('エコバッグがあるので大丈夫です')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('bag_no')
    r.advance()
    r.choose(2) // cash
    r.advance() // bye
    r.advance() // outside
    r.advance() // home
    expect(r.view().kind).toBe('end')
  })

  it('weekend_busy (the aquarium moved to next weekend): no aquarium thought even with aquarium_date', () => {
    const r = new QuestRunner({ ...quest, start: 'news' }, fresh({ aquarium_date: true, weekend_busy: true }))
    r.advance()
    expect(nodeOf(r)).toBe('queue')
  })

  for (const id of ['order', 'karashi', 'small_talk', 'bag']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it('every item on the sign, every pair and every three of them can be ordered', () => {
    const items = ['大根', '卵', 'ちくわ', 'こんにゃく', '牛すじ']
    const orders: string[] = [...items]
    for (const a of items) for (const b of items) if (a !== b) {
      orders.push(`${a}と${b}`)
      for (const c of items) if (c !== a && c !== b) orders.push(`${a}と${b}と${c}`)
    }
    for (const o of orders) {
      for (const tail of ['をください', 'お願いします']) expect(start('order').submit(o + tail), o + tail).toEqual({ correct: true })
    }
  })

  it.each([
    ['order', '大根と卵をください'],
    ['order', '大根と卵を一つずつお願いします'],
    ['order', 'じゃあ、大根と卵とちくわをください'],
    ['order', '牛すじを二つと大根を一つください'],
    ['order', '卵2つと大根1つお願いします'],
    ['order', '大根を一つください'],
    ['order', '大根と牛すじにします'],
    ['order', '全部一つずつください'],
    ['order', '大根を一つと卵を二つください'],
    ['order', '大根1つと卵1つお願いします'],
    ['order', '大根と卵とちくわとこんにゃくをください'],
    ['small_talk', 'そうですね、本当に寒くなりましたね'],
    ['karashi', 'いいえ'],
    ['bag', '袋に入れてください'],
    ['karashi', 'はい、お願いします'],
    ['karashi', 'からしをおねがいします'],
    ['small_talk', '急に寒くなりましたね'],
    ['small_talk', 'そうですね、寒くなりましたね'],
    ['small_talk', '本当に寒くなりましたね'],
    ['small_talk', 'ええ、すっかり冬らしくなりましたね'],
    ['bag', 'お願いします'],
    ['bag', '袋お願いします'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['order', 'はい'],
    ['order', 'おでん'],
    ['small_talk', 'はい'],
    ['small_talk', 'そうですね'],
    ['small_talk', '寒い'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('寒いですね (the state, not the change) branches to the clerk modelling the change', () => {
    for (const answer of ['寒いですね', 'そうですね、寒いですね', '外は寒かったです']) {
      const r = start('small_talk')
      expect(r.submit(answer), answer).toEqual({ correct: true })
      expect(nodeOf(r), answer).toBe('samui')
    }
  })

  it('the oden sign is a document listing the five items and カラシ on request', () => {
    const s = quest.nodes.sign
    if (s?.type !== 'line') throw new Error('sign is not a line')
    expect(s.style).toBe('document')
    for (const w of ['大根', '卵', 'ちくわ', 'こんにゃく', '牛すじ', 'カラシ']) expect(s.text.raw).toContain(w)
  })

  it('the queue choice: the long story is the etiquette slip', () => {
    const c = quest.nodes.queue
    if (c?.type !== 'choice') throw new Error('queue is not a choice')
    expect(c.options[2]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[1]?.etiquette).toBeUndefined()
  })

  it('the payment options keep their full English (the 1,000-yen comma is quoted)', () => {
    const c = quest.nodes.pay
    if (c?.type !== 'choice') throw new Error('pay is not a choice')
    expect(c.options[2]?.en).toBe('(Put a 1,000-yen note in the cash tray)')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day4-konbini-oden')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day4.yaml plays the oden konbini in the evening, after the ticket split and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day4.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day4-ticket-split' })
    expect(day.slots[1]).toEqual({ quest: 'day4-konbini-oden', location: 'konbini', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
