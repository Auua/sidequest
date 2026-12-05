// Scripted playthrough of the real day7-100yen quest (content/quests/day7/100yen.yaml) with QuestRunner.
// Sunday noon at the 百円ショップ by the station: the shelf and aisle signs (〜用, 〜と書いてあります), plates and
// chopsticks for two (promised_to_cook → tonight's 肉じゃが with ハルト; otherwise stocking up), asking a clerk where
// the chopsticks are, reading a price tag aloud for an older customer, and the register.
// Carry-over from earlier days: 通路 (day1-super, with 〜はどこにありますか) and the day6-train grammar g-tochuu
// (レジに向かう途中で) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day7/100yen.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean | string> = {}): StoryState => ({
  day: 7,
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
const COOK = { promised_to_cook: true }
const start = (id: string, flags: Record<string, boolean | string> = COOK) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day7-100yen playthrough', () => {
  it('promised_to_cook: signs, plates and chopsticks for two, the price tag, the register', () => {
    const r = new QuestRunner(quest, fresh(COOK))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('purpose_cook', () => r.advance())
    step('entrance', () => r.advance())
    step('entrance_think', () => r.advance())
    step('signs', () => r.advance())
    step('aisle_pick', () => r.choose(0))
    step('plates_shelf', () => r.advance())
    step('plates_pick', () => r.choose(0))
    step('chopsticks_where', () => {
      expect(r.submit('すみません')).toEqual({ correct: false })
      expect(r.submit('すみません、お箸はどこにありますか')).toEqual({ correct: true })
    })
    step('clerk_where', () => r.advance())
    step('chopsticks', () => r.choose(0))
    step('otoshibuta', () => r.advance())
    step('granny_intro', () => r.advance())
    step('granny', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('330円と書いてあります')).toEqual({ correct: true })
    })
    step('granny_thanks', () => r.advance())
    step('register', () => r.submit('大丈夫です'))
    step('total_nobag', () => r.advance())
    step('outside_cook', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.flags['bought_tableware']).toBe(true)

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:通路', // carried over from day1-super
        'word:二人分',
        'word:食器',
        'word:値札',
        'word:用品',
        'word:落とし蓋',
        'grammar:g-to-kaite-aru',
        'grammar:g-ichi',
        'grammar:g-tochuu', // carried over from day6-train
      ]),
    )
    expect(lineOf('otoshibuta').text.raw).toContain('「煮物用」と書いてある')
    expect(lineOf('purpose_cook').text.raw).toContain('肉じゃが')
  })

  it('without the promise she is stocking up; the wrong aisle and the bag branch still reach the end', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // arrive
    expect(nodeOf(r)).toBe('purpose_stock')
    r.advance()
    r.advance() // entrance
    r.advance() // entrance_think
    r.advance() // signs
    r.choose(1) // the cleaning aisle
    expect(nodeOf(r)).toBe('wrong_aisle')
    expect(lineOf('wrong_aisle').text.raw).toContain('用」と書いてある')
    r.advance()
    expect(nodeOf(r)).toBe('plates_shelf')
    r.advance()
    r.choose(1)
    expect(r.submit('箸はどこですか')).toEqual({ correct: true })
    r.advance() // clerk_where
    r.choose(2)
    r.advance() // otoshibuta
    r.advance() // granny_intro
    expect(r.submit('330円です')).toEqual({ correct: true })
    r.advance() // granny_thanks
    expect(r.submit('はい、お願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('total_bag')
    r.advance()
    expect(nodeOf(r)).toBe('outside_stock')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).not.toContain('word:約束') // no longer a teach word (round 1 trim)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:二人分', 'grammar:g-to-kaite-aru']))
  })

  it('opening the chopsticks bag before paying is the etiquette slip; afterwards only the two sensible options remain', () => {
    const r = start('chopsticks')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('chopsticks_again')
    const c = quest.nodes['chopsticks']
    if (c?.type !== 'choice') throw new Error('chopsticks is not a choice')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, true, false])
    const again = quest.nodes['chopsticks_again']
    if (again?.type !== 'choice') throw new Error('chopsticks_again is not a choice')
    expect(again.options.map((o) => o.text.raw)).toEqual([c.options[0]?.text.raw, c.options[2]?.text.raw])
    expect(again.options.every((o) => !o.etiquette && o.next === 'otoshibuta')).toBe(true)
    r.choose(1)
    expect(nodeOf(r)).toBe('otoshibuta')
  })

  for (const id of ['chopsticks_where', 'granny', 'register']) {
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
    ['chopsticks_where', 'お箸はどこにありますか'],
    ['chopsticks_where', 'あの、すみません、お箸はどこですか'],
    ['chopsticks_where', 'すいません、お箸を探しているんですが'],
    ['chopsticks_where', 'おはしはどこにありますか'],
    ['chopsticks_where', 'あの、すいません、お箸ってどこですか'],
    ['granny', '値札には330円と書いてあります'],
    ['granny', 'これ、330円です'],
    ['granny', '330円になってます'],
    ['register', 'マイバッグがあるので大丈夫です'],
    ['register', '袋はいらないです'],
    ['granny', 'ええと、330円って書いてあります'],
    ['granny', '税込で330円と書いてありますよ'],
    ['granny', '３３０円と書いてあります'],
    ['granny', 'さんびゃくさんじゅうえんとかいてあります'],
    ['granny', 'いいですよ、330円と書いてあります'],
    ['register', 'いえ、大丈夫です'],
    ['register', 'エコバッグがあるので大丈夫です'],
    ['register', '結構です'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['register', 'お願いします'],
    ['register', 'はい、１枚お願いします'],
    ['register', 'じゃあ、袋お願いします'],
    ['register', 'レジ袋ください'],
  ])('register: %s → the bag branch', (_id, answer) => {
    const r = start('register')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('total_bag')
  })

  it.each([
    ['chopsticks_where', 'すみません'],
    ['chopsticks_where', 'お箸'],
    ['granny', 'はい'],
    ['granny', '110円です'],
    ['granny', 'わかりません'],
    ['register', 'いいです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day7-100yen')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day7.yaml starts with the 百円ショップ at noon, away at the station shops, and ends with the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day7.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day7-100yen', location: 'station', time: '昼', away: 'station-shops' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
