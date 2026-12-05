// Scripted playthrough of the real day7-mama-line quest (content/quests/day7/mama-line.yaml) with QuestRunner.
// Sunday 夜 at home: 母 checks in on LINE (presentation: phone). Casual questions without か and with dropped
// particles (晩ご飯食べた？, 風邪ひいてない？, 切符ちゃんと取れてる？), answered casually. The ticket question names the
// return day from day3-family-line (return_day 28|29|30|31); unset, 母 asks again and the answer sets it.
// With promised_to_cook (day1-line) 母 asks who ate the 肉じゃが, and the player may mention ハルト or not.
// Carry-over from earlier days: 風邪, 切符, 新幹線, 早め, 混む (day3-family-line) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day7/mama-line.yaml', 'utf8')
let quest: CompiledQuest
type Flags = Record<string, boolean | string | number>
const fresh = (flags: Flags = {}): StoryState => ({
  day: 7,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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
const start = (id: string, flags: Flags = { return_day: 29 }) => new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day7-mama-line playthrough', () => {
  it('return_day 29 + promised_to_cook: ate, no cold, the です／ます slip, 肉じゃが, mentions ハルト, ticket booked, おやすみ', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29, promised_to_cook: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('ask_dinner', () => {
      expect(r.view()).toMatchObject({ kind: 'input', speaker: 'mama' })
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('うん、食べたよ')).toEqual({ correct: true })
    })
    step('ask_cold', () => {
      expect(r.submit('うん')).toEqual({ correct: false }) // skips the plain-form reply being drilled
      expect(r.submit('うん、大丈夫。元気だよ')).toEqual({ correct: true })
    })
    step('cold_ok', () => r.advance())
    step('weekend', () => {
      r.choose(3) // です／ます to her own mother: the etiquette slip
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('weekend', () => r.choose(0))
    step('who_ate', () => r.choose(1))
    step('news_person', () => r.advance())
    step('ticket_29', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('うん、もう取ったよ')).toEqual({ correct: true })
    })
    step('booked', () => r.advance())
    step('goodnight', () => {
      expect(r.submit('はーい')).toEqual({ correct: false })
      expect(r.submit('うん、お母さんもね。おやすみ')).toEqual({ correct: true })
    })
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.return_day).toBe(29)

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:風邪', 'word:切符', 'word:新幹線', // carried over from day3-family-line
        'word:晩ご飯', 'word:初耳',
        'grammar:g-futsuu-gimon',
      ]),
    )
  })

  it('no promise: 肉じゃが goes straight to 母 asking for one too; a bit of a cold branches', () => {
    const r = start('ask_cold', { return_day: 28 })
    expect(r.submit('ちょっと風邪気味かも')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cold_bit')
    r.advance()
    r.choose(0)
    expect(nodeOf(r)).toBe('nikujaga_mom')
    r.advance()
    expect(nodeOf(r)).toBe('ticket_28')
    expect(r.submit('まだ取ってない')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('not_yet')
    r.advance()
    expect(nodeOf(r)).toBe('goodnight')
  })

  it('promised_to_cook, keeping ハルト private: 友達 → 母 asks for 肉じゃが too', () => {
    const r = start('weekend', { return_day: 31, promised_to_cook: true })
    r.choose(0)
    expect(nodeOf(r)).toBe('who_ate')
    r.choose(0)
    expect(nodeOf(r)).toBe('nikujaga_mom')
    r.advance()
    expect(nodeOf(r)).toBe('ticket_31')
  })

  it('other weekend replies: the date option and the plain one', () => {
    const a = start('weekend', { return_day: 30 })
    a.choose(1)
    expect(nodeOf(a)).toBe('news_person')
    a.advance()
    expect(nodeOf(a)).toBe('ticket_30')
    const b = start('weekend', { return_day: 30 })
    b.choose(2)
    expect(nodeOf(b)).toBe('weekend_plain')
  })

  it.each([
    ['29日に帰るよ', 'ticket_29', 29],
    ['28日の夜かな', 'ticket_28', 28],
    ['30日になりそう', 'ticket_30', 30],
    ['大晦日かな', 'ticket_31', 31],
    ['元日に帰る', 'ticket_31', 31],
  ])('return_day unset: 母 asks again; %s → %s and sets return_day %s', (answer, node, day) => {
    const r = start('weekend', {})
    r.choose(2)
    r.advance()
    expect(nodeOf(r)).toBe('ask_day')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    expect(r.state.flags.return_day).toBe(day)
  })

  it('return_day unset and still undecided: no ticket question, return_day stays unset', () => {
    const r = start('ask_day', {})
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('ごめん、まだ決まってない')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('undecided')
    r.advance()
    expect(nodeOf(r)).toBe('goodnight')
    expect(r.state.flags.return_day).toBeUndefined()
  })

  it.each([
    ['ask_dinner', 'もう食べた'],
    ['ask_dinner', 'うん、肉じゃが作って食べたよ'],
    ['ask_dinner', 'ちゃんと食べたよ'],
    ['ask_cold', 'ひいてないよ'],
    ['ask_cold', 'うん、風邪はひいてないよ'],
    ['ask_cold', '大丈夫、ありがとう'],
    ['ticket_29', '取ったよ'],
    ['ticket_29', '取れてるよ'],
    ['ask_cold', 'ううん、ひいてないよ'],
    ['ask_dinner', 'さっき食べたよ'],
    ['ticket_29', 'うん、予約してあるよ'],
    ['ticket_29', '大丈夫、もう買った'],
    ['ticket_29', 'まだ'],
    ['ticket_29', 'ごめん、まだ。明日取るね'],
    ['ask_day', 'うーん、決まってないよ'],
    ['goodnight', 'おやすみなさい'],
    ['goodnight', 'うん、暖かくして寝るね。おやすみ'],
    ['goodnight', 'おやすみ、母さんもね'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_dinner', 'うん'],
    ['ask_cold', 'はい'],
    ['ticket_29', 'はい'],
    ['ask_day', 'はい'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day7-mama-line')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    expect(quest.presentation).toBe('phone')
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day7.yaml has the mama LINE at home in the 夜 after the 肉じゃが and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day7.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day7-mama-line')
    expect(day.slots[i]).toEqual({ quest: 'day7-mama-line', location: 'home', time: '夜' })
    expect(day.slots[i - 1]).toMatchObject({ quest: 'day7-nikujaga' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
    expect(i).toBe(day.slots.length - 2)
  })
})
