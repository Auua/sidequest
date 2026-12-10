// Scripted playthrough of the real day9-post-office quest (content/quests/day9/post-office.yaml) with QuestRunner.
// Tuesday evening at the 郵便局 by the station: the ticket machine (etiquette: walking straight to a free window),
// sending two bottles of 地酒 to her 実家 (中身, 割れ物), 元払い vs 着払い, the ゆうパック label and 「逆さま厳禁」
// (〜ってどういう意味ですか / 〜という意味です), 何日に着きますか, and a LINE to 母.
// Carry-over from earlier days: 窓口 (day6-aquarium), 届く (day8-release), 予定 (day3) and the day7-100yen grammar
// g-to-kaite-aru; return_day (day3-family-line) picks the purpose line.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day9/post-office.yaml', 'utf8')
let quest: CompiledQuest
type Flags = Record<string, boolean | string | number>
const fresh = (flags: Flags = {}): StoryState => ({
  day: 9,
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (id: string, flags: Flags = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day9-post-office playthrough', () => {
  it('return_day 29: ticket, window, 元払い, the label question, the arrival date and 母', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29 }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('purpose_29', () => r.advance())
    step('machine', () => r.advance())
    step('ticket_pick', () => r.choose(0))
    step('ticket_got', () => r.advance())
    step('call', () => r.advance())
    step('window', () => {
      expect(r.submit('お願いします')).toEqual({ correct: false })
      expect(r.submit('すみません、この荷物を送りたいんですが')).toEqual({ correct: true })
    })
    step('contents', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('日本酒です')).toEqual({ correct: true })
    })
    step('fragile', () => r.advance())
    step('pay', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('元払いでお願いします')).toEqual({ correct: true })
    })
    step('pay_ok', () => r.advance())
    step('label', () => r.advance())
    step('label_q', () => {
      expect(r.submit('逆さま厳禁')).toEqual({ correct: false })
      expect(r.submit('逆さま厳禁ってどういう意味ですか')).toEqual({ correct: true })
    })
    step('label_explain', () => r.advance())
    step('fill', () => r.advance())
    step('when', () => {
      expect(r.submit('いつ')).toEqual({ correct: false })
      expect(r.submit('何日に着きますか')).toEqual({ correct: true })
    })
    step('when_answer', () => r.advance())
    step('line_mama', () => r.advance())
    step('mama_reply', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.flags['sent_year_end_gift']).toBe(true)

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:窓口', // carried over from day6-aquarium
        'word:届く', // carried over from day8-release
        'word:予定', // carried over from day3
        'word:実家',
        'word:割れ物',
        'word:元払い',
        'word:着払い',
        'word:逆さま',
        'word:厳禁',
        'grammar:g-to-kaite-aru', // carried over from day7-100yen
      ]),
    )
    expect(lineOf('purpose_29').text.raw).toContain('２９日')
    expect(lineOf('label_explain').text.raw).toContain('という意味です')
    expect(lineOf('when_answer').text.raw).toContain('１０日の木曜日')
  })

  it('without return_day 29 the purpose line stays vague (年末に)', () => {
    for (const flags of [{}, { return_day: 28 }, { return_day: 31 }] as Flags[]) {
      const r = new QuestRunner(quest, fresh(flags))
      r.advance()
      expect(nodeOf(r)).toBe('purpose_other')
    }
    expect(lineOf('purpose_other').text.raw).toContain('年末に')
    expect(lineOf('purpose_other').text.raw).not.toContain('２９日')
  })

  it('walking straight to the free window is the slip; afterwards only the two ticket options remain', () => {
    const r = start('ticket_pick')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('ticket_again')
    const c = quest.nodes['ticket_pick']
    if (c?.type !== 'choice') throw new Error('ticket_pick is not a choice')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    const again = quest.nodes['ticket_again']
    if (again?.type !== 'choice') throw new Error('ticket_again is not a choice')
    expect(again.options.map((o) => o.text.raw)).toEqual([c.options[0]?.text.raw, c.options[1]?.text.raw])
    expect(again.options.every((o) => !o.etiquette)).toBe(true)
    r.choose(1) // the 貯金・保険 ticket: a harmless detour
    expect(nodeOf(r)).toBe('wrong_ticket')
    r.advance()
    expect(nodeOf(r)).toBe('ticket_got')
  })

  it('着払い branches to her own correction; asking what the words mean gets the explanation and the question again', () => {
    let r = start('pay')
    expect(r.submit('着払いでお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_slip')
    r.advance()
    expect(nodeOf(r)).toBe('pay_ok')

    r = start('pay')
    expect(r.submit('すみません、着払いってどういう意味ですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_explain')
    expect(lineOf('pay_explain').text.raw).toContain('という意味です')
    r.advance()
    expect(nodeOf(r)).toBe('pay_after')
    expect(r.submit('着払いで')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_slip')

    for (const a of ['着払いにしてください', '受け取る人が払います']) {
      r = start('pay')
      expect(r.submit(a)).toEqual({ correct: true })
      expect(nodeOf(r)).toBe('pay_slip')
    }
    r = start('pay')
    expect(r.submit('どちらがいいですか')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_explain')
    expect(lineOf('pay_slip').text.raw).toContain('失礼')
    expect(lineOf('pay_ok').text.raw).toMatch(/^元払いですね/)

    r = start('pay_after')
    expect(r.submit('じゃあ、元払いで')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pay_ok')
  })

  for (const id of ['window', 'contents', 'pay', 'label_q', 'when']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(5)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['window', 'これ、お願いします'],
    ['window', 'この荷物を実家に送りたいんですが'],
    ['window', 'すみません、これ、ゆうパックで送ってもらえますか'],
    ['window', 'こんばんは。荷物を送りたいのですが'],
    ['contents', 'お酒です'],
    ['contents', '中身は日本酒です'],
    ['contents', '日本酒が二本入っています'],
    ['contents', 'にほんしゅです'],
    ['pay', 'もとばらいで'],
    ['pay', '今払います'],
    ['pay', '元払いがいいです'],
    ['label_q', 'すみません、これ、どういう意味ですか'],
    ['label_q', 'さかさまげんきんってどういういみですか'],
    ['label_q', '逆さま厳禁って？'],
    ['label_q', '逆さま厳禁にも印をつけたほうがいいですか'],
    ['when', 'いつ届きますか'],
    ['when', 'なんにちにつきますか'],
    ['when', 'なんにちごろつきますか'], // ai-review 2026-12-10 #3
    ['when', '何日ぐらいかかりますか'],
    ['when', '到着はいつですか'],
    // language review round 1
    ['window', 'これ、送れますか'],
    ['window', 'ゆうパックお願いします'],
    ['contents', '日本酒です。２本です'],
    ['pay', '送料は私が払います'],
    ['label_q', '逆さま厳禁の意味がわからないんですが'],
    ['when', 'いつ頃着きますか'],
    ['when', 'いつ着きます？'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['window', 'お願いします'],
    ['window', 'はい'],
    ['contents', 'はい'],
    ['contents', '荷物です'],
    ['contents', '割れ物です'],
    ['pay', 'はい'],
    ['label_q', '逆さま厳禁'],
    ['label_q', 'わかりません'],
    ['when', '何日'],
    ['when', 'いつ'],
    ['when', 'いつ着く'], // curt to a clerk (language review round 1)
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day9-post-office')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day9.yaml has the post office after kohai-intro, away at the post office in the evening, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day9.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day9-post-office')
    expect(day.slots[i]).toEqual({ quest: 'day9-post-office', location: 'station', time: '夕方', away: 'post-office' })
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day9-kohai-intro' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
