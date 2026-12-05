// Scripted playthrough of the real day6-aquarium-dinner quest (content/quests/day6/aquarium-dinner.yaml) with QuestRunner.
// Dinner at いつものファミレス (day3-date) after the outing: talk about the day (day6_plan: aquarium | zoo), 普通形と思う,
// and, with promised_to_cook (day1-line), tomorrow's 肉じゃが at her place (sets up day 7).
// Carry-over from earlier days: ファミレス (day2-date-plan, day3-date), 約束 and 楽しみ (day1-line, day3-date),
// g-ichiban and g-kankeisetsu (day6-aquarium) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day6/aquarium-dinner.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean | string> = {}): StoryState => ({
  day: 6,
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
const AQ = { day6_plan: 'aquarium', promised_to_cook: true }
const start = (id: string, flags: Record<string, boolean | string> = AQ) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day6-aquarium-dinner playthrough', () => {
  it('aquarium + promised_to_cook: the day, と思う, and tomorrow’s 肉じゃが', () => {
    const r = new QuestRunner(quest, fresh(AQ))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('nose', () => r.choose(0))
    step('menu', () => r.advance())
    step('pick', () => r.choose(0))
    step('served', () => r.advance())
    step('aq_popular', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('ペンギンだと思う')).toEqual({ correct: true })
    })
    step('popular_same', () => r.advance())
    step('colder', () => r.advance())
    step('cook_ask', () => r.choose(0))
    step('cook_time', () => {
      expect(r.submit('いいよ')).toEqual({ correct: false })
      expect(r.submit('6時ごろにはできると思う')).toEqual({ correct: true })
    })
    step('cook_buy', () => r.choose(0))
    step('cook_list', () => r.advance())
    step('pay', () => r.advance())
    step('bye', () => r.choose(0))
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:ファミレス', // carried over from day2-date-plan / day3-date
        'word:約束', // carried over from day1-line / day3-date
        'word:人気',
        'word:材料',
        'word:割り勘', // carried over from day3-date
        'grammar:g-to-omou',
        'grammar:g-ichiban', // carried over from day6-aquarium
        'grammar:g-kankeisetsu', // carried over from day6-aquarium
      ]),
    )
    expect(lineOf('colder').text.raw).toContain('寒くなると思う')
    expect(lineOf('cook_list').text.raw).toContain('肉じゃが')
  })

  it('zoo path without the promise: the panda cub, then she offers to cook for him next time', () => {
    const r = new QuestRunner(quest, fresh({ day6_plan: 'zoo' }))
    r.advance() // arrive
    r.choose(2) // nose: wipe quietly
    r.advance() // menu
    r.choose(1) // pick
    r.advance() // served
    expect(nodeOf(r)).toBe('zoo_popular')
    expect(r.submit('キリンだと思います')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('popular_other')
    r.advance()
    r.advance() // colder
    expect(nodeOf(r)).toBe('next_time')
    r.choose(1)
    expect(nodeOf(r)).toBe('next_time_reply')
    r.advance()
    expect(nodeOf(r)).toBe('pay')
    r.advance()
    expect(nodeOf(r)).toBe('bye')
    r.choose(1)
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:楽しみ', 'grammar:g-to-omou']))
    expect(r.state.taughtToday).not.toContain('word:材料')
  })

  it('weekend_busy + promised_to_cook: he asks about tomorrow evening, not "are you free tomorrow"', () => {
    const r = start('cook_gate', { day6_plan: 'zoo', promised_to_cook: true, weekend_busy: true })
    expect(nodeOf(r)).toBe('cook_ask_busy')
    const c = quest.nodes['cook_ask_busy']
    if (c?.type !== 'choice') throw new Error('cook_ask_busy is not a choice')
    expect(c.text?.raw).toContain('週末は忙しいって言ってたけど')
    expect(c.options[0]?.text.raw).toBe('うん、夜なら大丈夫。うちで作るね。')
    r.choose(0)
    expect(nodeOf(r)).toBe('cook_time')
    expect(r.submit('6時くらいに来て')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cook_buy')
    expect(start('cook_gate', { day6_plan: 'zoo', promised_to_cook: true }).view()).toMatchObject({ nodeId: 'cook_ask' })
  })

  it('popular: the obvious favourites agree (だよな), the others branch to そうかもな', () => {
    for (const a of ['ペンギンだと思います', 'さっき見たクラゲかな', 'ペンギンが一番人気だった']) {
      const r = start('aq_popular')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('popular_same')
    }
    for (const a of ['あそこで泳いでた魚だと思う', 'エイ', 'イワシの群れ', '魚の群れかな']) {
      const r = start('aq_popular')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('popular_other')
    }
    const zoo = { day6_plan: 'zoo' }
    for (const a of ['木に登ってた赤ちゃん', '木に登っていた赤ちゃんだと思う', 'パンダの赤ちゃんに決まってるでしょ']) {
      const r = start('zoo_popular', zoo)
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('popular_same')
    }
    for (const a of ['ゾウ', 'ライオンかな']) {
      const r = start('zoo_popular', zoo)
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('popular_other')
    }
  })

  it('blowing your nose hard at the table is the etiquette slip, and loops back', () => {
    const r = start('nose')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('nose')
    const c = quest.nodes['nose']
    if (c?.type !== 'choice') throw new Error('nose is not a choice')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, true, false])
  })

  for (const id of ['aq_popular', 'zoo_popular', 'cook_time']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const flags = id === 'zoo_popular' ? { day6_plan: 'zoo', promised_to_cook: true } : AQ
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(5)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id, flags)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          expect(nodeOf(r), `${id}: ${typed}`).toBe(n.next)
        }
      }
    })
  }

  it.each([
    ['aq_popular', 'クラゲがいちばん人気だったと思う'],
    ['aq_popular', 'やっぱりペンギンじゃないかな'],
    ['aq_popular', 'イワシの群れかな'],
    ['aq_popular', 'クラゲ'],
    ['zoo_popular', 'やっぱりパンダの赤ちゃんだと思うよ'],
    ['zoo_popular', 'キリンかな'],
    ['cook_time', '6時ごろ来て'],
    ['cook_time', 'じゃあ、7時に来て'],
    ['cook_time', '6時半ごろにはできてると思う'],
    ['cook_time', '5時半がいいと思う'],
    ['cook_time', '６時ごろには、できると思う'],
    ['cook_time', 'ろくじごろきて'],
    ['cook_time', '六時ごろ来て'],
    ['cook_time', '7時ごろに来られる？'],
    ['cook_time', '6時くらいに来て'],
    ['cook_time', '6時ごろ来てね'],
    ['cook_time', '6時ぐらいかな'],
    ['cook_time', '6時ごろにはできると思います'],
    ['cook_time', '7時でいいよ'],
    ['cook_time', '6時ごろおいで'],
    ['aq_popular', 'ペンギンだと思います'],
    ['aq_popular', 'クラゲがいちばん人気だったと思います'],
  ])('%s accepts %s', (id, answer) => {
    const flags = id === 'zoo_popular' ? { day6_plan: 'zoo' } : AQ
    expect(start(id, flags).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['aq_popular', 'うん'],
    ['aq_popular', 'と思う'],
    ['zoo_popular', 'うん'],
    ['cook_time', 'うん'],
    ['cook_time', 'いいよ'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day6-aquarium-dinner')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day6.yaml has the dinner at the famires at night, after the aquarium and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day6.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day6-aquarium-dinner')
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day6-aquarium' })
    expect(day.slots[i]).toEqual({ quest: 'day6-aquarium-dinner', location: 'famires', time: '夜' })
    expect(day.slots[i + 1]).toMatchObject({ review: true })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
