// Scripted playthrough of the real day5-aquarium-plan quest (content/quests/day5/aquarium-plan.yaml) with QuestRunner.
// Carry-over from earlier days: 水族館 (day1-line), 寒波 (day4), 格好 (day4-konbini-oden), 楽しみ (days 1–3) and
// g-te-oku (day3) are taught again here; aquarium_date / weekend_busy (day1-line) pick tomorrow's plan.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day5/aquarium-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean | string> = {}): StoryState => ({
  day: 5,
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
const start = (id: string, flags: Record<string, boolean | string> = { day6_plan: 'aquarium' }) =>
  new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day5-aquarium-plan playthrough', () => {
  it('aquarium path: どうやって行くの, 何番出口, 駅の改札で, 10時, dress warmly, おやすみ', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('stamp_in', () => r.advance())
    step('aq_intro', () => r.advance())
    expect(r.state.flags.day6_plan).toBe('aquarium')
    step('ask_how', () => {
      expect(r.submit('ありがとう')).toEqual({ correct: false })
      expect(r.submit('どうやって行くの？')).toEqual({ correct: true })
    })
    step('aq_how', () => r.advance())
    step('ask_exit', () => {
      expect(r.submit('わかった')).toEqual({ correct: false })
      expect(r.submit('何番出口？')).toEqual({ correct: true })
    })
    step('aq_exit', () => r.advance())
    step('ask_meet', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('駅の改札で')).toEqual({ correct: true })
    })
    step('ask_time', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('10時でいい？')).toEqual({ correct: true })
    })
    step('confirm', () => r.choose(0))
    step('cold', () => r.choose(0))
    step('goodnight', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('私も楽しみ、おやすみ')).toEqual({ correct: true })
    })
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:水族館', // carried over from day1-line
        'word:寒波', // carried over from day4
        'word:格好', // carried over from day4-konbini-oden
        'word:乗り換え',
        'word:出口',
        'word:改札',
        'word:待ち合わせ',
        'grammar:g-he-de-to',
        'grammar:g-douyatte-dono',
        'grammar:g-te-oku', // carried over from day3
      ]),
    )
  })

  it('zoo path (no aquarium date): the panda cub from the news, 動物園前駅 exit 1, partner +1', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // stamp_in
    expect(nodeOf(r)).toBe('zoo_news')
    r.advance()
    expect(nodeOf(r)).toBe('zoo_invite')
    r.choose(0)
    expect(nodeOf(r)).toBe('zoo_set')
    r.advance()
    expect(r.state.flags.day6_plan).toBe('zoo')
    expect(r.state.relationships.partner).toBe(1)
    expect(r.submit('電車で行くの？')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('zoo_how')
    r.advance()
    expect(r.submit('どの出口から出ればいいの')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('zoo_exit')
    const exit = quest.nodes.zoo_exit
    if (exit?.type !== 'line') throw new Error('zoo_exit is not a line')
    expect(exit.text.raw).toContain('１番出口')
    expect(exit.text.raw).toContain('１０時から')
  })

  it('aquarium date but busy this weekend: the aquarium waits, tomorrow is the zoo', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true, weekend_busy: true }))
    r.advance() // stamp_in
    expect(nodeOf(r)).toBe('aq_later')
    r.advance()
    expect(nodeOf(r)).toBe('zoo_news')
    r.advance()
    expect(nodeOf(r)).toBe('zoo_busy')
    r.choose(0)
    r.advance() // zoo_set
    expect(r.state.flags.day6_plan).toBe('zoo')
  })

  it('busy, no aquarium date: straight to the zoo invitation that acknowledges the busy weekend', () => {
    const r = new QuestRunner(quest, fresh({ weekend_busy: true }))
    r.advance()
    r.advance() // zoo_news
    expect(nodeOf(r)).toBe('zoo_busy')
  })

  it('meeting over there or being picked up both land on the ticket gates; other times come back to 10時', () => {
    let r = start('ask_meet')
    expect(r.submit('中央駅で')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('meet_there')
    r.choose(0)
    expect(nodeOf(r)).toBe('ask_time')
    r = start('ask_meet')
    expect(r.submit('迎えに来て')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pickup')
    r.choose(1)
    expect(nodeOf(r)).toBe('ask_time')

    r = start('ask_time')
    expect(r.submit('9時半はどう？')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_early')
    r.choose(0)
    expect(nodeOf(r)).toBe('confirm')
    r = start('ask_time')
    expect(r.submit('9時半ごろ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_early')
    r = start('ask_time')
    expect(r.submit('昼過ぎかな')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_late')
    r = start('ask_time')
    expect(r.submit('11時がいいな')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('time_late')
    r = start('ask_time')
    expect(r.submit('何時でもいいよ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('confirm')
  })

  it('the vague "around ten-ish" is the etiquette slip, shown once', () => {
    const r = start('confirm')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('confirm_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('cold')
    const c = quest.nodes.confirm
    if (c?.type !== 'choice') throw new Error('confirm is not a choice')
    expect(c.options[2]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[1]?.etiquette).toBeUndefined()
  })

  const resolved: Record<string, string> = { how_gate: 'aq_how', exit_gate: 'aq_exit' }
  for (const id of ['ask_how', 'ask_exit', 'ask_meet', 'ask_time', 'goodnight']) {
    it(`${id}: every answer, in kanji and in kana, goes to next`, () => {
      const n = inputOf(id)
      expect(n.accept.length).toBeGreaterThanOrEqual(10)
      for (const a of n.accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), `${id}: ${typed}`).toEqual({ correct: true })
          // how_gate / exit_gate are branch nodes: with day6_plan aquarium the runner lands on the aquarium line.
          expect(nodeOf(r), `${id}: ${typed}`).toBe(resolved[n.next] ?? n.next)
        }
      }
    })
  }

  it.each([
    ['ask_how', 'で、どうやって行くの'],
    ['ask_how', 'どの駅で降りるの？'],
    ['ask_how', 'ありがとう、どのくらいかかるの？'],
    ['ask_exit', '駅の何番出口？'],
    ['ask_exit', 'でぐちどこ'], // 出口 read でぐち (readings pin, ai-review 2026-12-05 #2)
    ['ask_exit', 'そっか、どの出口が近いの？'],
    ['ask_meet', 'いつもの駅の改札で'],
    ['ask_meet', 'じゃあ、改札の前で'],
    ['ask_time', '十時にしよう'],
    ['ask_time', '朝10時はどう'],
    ['ask_time', '10時ごろかな'],
    ['goodnight', 'うん、おやすみなさい'],
    ['goodnight', 'また明日ね、おやすみ'],
    ['goodnight', 'また明日ね'],
    ['ask_meet', '最寄り駅の改札で'],
    ['ask_exit', 'どこから出るの？'],
    ['ask_time', 'うん、10時でいいよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_how', 'うん'],
    ['ask_how', 'ありがとう'],
    ['ask_exit', 'うん'],
    ['ask_meet', 'はい'],
    ['ask_time', 'うん'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('both routes: same train, same change at 中央駅, meeting at 10時 at the ticket gates', () => {
    for (const id of ['aq_how', 'zoo_how']) {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      expect(n.text.raw).toContain('電車で行こう')
      expect(n.text.raw).toContain('中央駅で一回乗り換え')
    }
    const c = quest.nodes.confirm
    if (c?.type !== 'choice') throw new Error('confirm is not a choice')
    expect(c.text?.raw).toContain('１０時に、いつもの駅の改札')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day5-aquarium-plan')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day5.yaml plays the plan at home at night, after the sign-up slot and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day5.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day5-aquarium-plan')
    expect(day.slots[i]).toEqual({ quest: 'day5-aquarium-plan', location: 'home', time: '夜' })
    const signup = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day5-bonenkai-signup')
    expect(signup).toBeGreaterThanOrEqual(0)
    expect(i).toBeGreaterThan(signup)
    expect(i).toBe(day.slots.length - 2)
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
