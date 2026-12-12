// Scripted playthrough of the real day10-sore-throat quest (content/quests/day10/sore-throat.yaml) with QuestRunner.
// Carry-over from earlier days: インフルエンザ and はやる (day-10 news, day10-pair), 暖かい and 早め
// (day5-aquarium-plan), 夜中 (day10-pair) are taught again here; the target grammar g-ta-hou-ga-ii is new.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day10/sore-throat.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 10,
  completedToday: [],
  taughtToday: [],
  flags: {},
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

describe('day10-sore-throat playthrough', () => {
  it('main path: のどが痛い, 37.2度, advice, stays home if feverish, declines the visit, おやすみ', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('stamp_in', () => r.advance())
    step('how_day', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('ちょっとのどが痛い')).toEqual({ correct: true })
    })
    step('worried', () => r.advance())
    step('ask_fever', () => r.choose(0))
    step('measure', () => r.advance())
    step('tell_temp', () => {
      expect(r.submit('測った')).toEqual({ correct: false })
      expect(r.submit('37.2度')).toEqual({ correct: true })
    })
    step('advice', () => r.advance())
    step('drink', () => r.choose(1))
    step('tomorrow', () => r.choose(0))
    step('visit', () => {
      expect(r.submit('大丈夫')).toEqual({ correct: false }) // ambiguous after an offer
      expect(r.submit('うつるといけないから、来ないほうがいいよ')).toEqual({ correct: true })
    })
    step('visit_no', () => r.advance())
    expect(r.state.relationships.partner).toBe(1)
    step('goodnight', () => {
      expect(r.submit('ありがとう')).toEqual({ correct: false })
      expect(r.submit('心配してくれてありがとう、おやすみ')).toEqual({ correct: true })
    })
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.haruto_dropoff).toBeUndefined()

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:インフルエンザ', // carried over from the day-10 news and day10-pair
        'word:はやる', // carried over from the day-10 news and day10-pair
        'word:暖かい', // carried over from day5-aquarium-plan (早め, also carried, is on the slip path: tested below)
        'word:夜中', // carried over from day10-pair
      ]),
    )
    expect(taught).toEqual(expect.arrayContaining(['word:のど', 'word:熱', 'word:体温計', 'word:休む', 'word:お大事に', 'grammar:g-ta-hou-ga-ii']))
  })

  it('accepting the offer in request forms goes to the drop-off branch', () => {
    for (const a of ['お願いできる？', '持ってきてもらえる？', 'いいの？ありがとう', 'ほんと？うれしい']) {
      const r = start('visit')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('visit_yes')
    }
  })

  it('a cold or feeling tired both lead to the throat', () => {
    let r = start('how_day')
    expect(r.submit('風邪ひいたかも')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cold_how')
    r.choose(0)
    expect(nodeOf(r)).toBe('worried')
    r = start('how_day')
    expect(r.submit('今日は疲れた')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('tired')
    r.choose(1)
    expect(nodeOf(r)).toBe('worried')
  })

  it('going in with a fever is the etiquette slip, shown once; ハルト says to stay home (ないほうがいい)', () => {
    const r = start('tomorrow')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('tomorrow_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:うつる', 'word:早め', 'grammar:g-ta-hou-ga-ii']))
    r.choose(1)
    expect(nodeOf(r)).toBe('visit')
    const t = quest.nodes.tomorrow
    if (t?.type !== 'choice') throw new Error('tomorrow is not a choice')
    expect(t.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
  })

  it('accepting the visit: ハルト leaves a bag at the door (haruto_dropoff), then good night', () => {
    const r = start('visit')
    expect(r.submit('ありがとう、お願い')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('visit_yes')
    r.advance()
    expect(r.state.flags.haruto_dropoff).toBe(true)
    expect(r.state.relationships.partner).toBe(1)
    expect(nodeOf(r)).toBe('dropoff_msg')
    r.advance()
    expect(nodeOf(r)).toBe('dropoff')
    r.advance()
    expect(nodeOf(r)).toBe('goodnight')
  })

  for (const id of ['how_day', 'tell_temp', 'visit', 'goodnight']) {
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

  it.each([
    ['how_day', 'のどが痛い'],
    ['how_day', '実は、喉が痛くて'],
    ['how_day', 'なんかのどがイガイガする'],
    ['how_day', '仕事は大丈夫だったけど、のどが痛い'],
    ['tell_temp', '３７．２度'],
    ['tell_temp', '37度2分'],
    ['tell_temp', 'ちょっと熱がある'],
    ['tell_temp', '37.2度、微熱かな'],
    ['visit', '来ないほうがいいよ'],
    ['visit', 'ありがとう、でも大丈夫'],
    ['visit', 'インフルかもしれないから、来なくていいよ'],
    ['visit', '気持ちだけでうれしい'],
    ['how_day', 'のど痛いんだよね'],
    ['how_day', 'のどが痛くなっちゃって'],
    ['tell_temp', 'ちょっと熱あった'],
    ['tell_temp', '37度2分だったよ'],
    ['visit', 'うつしたくないから来ないで'],
    ['visit', 'ううん、大丈夫'],
    ['visit', '気持ちだけもらっとくね'],
    ['goodnight', 'ありがとね、おやすみ'],
    ['goodnight', 'うん、そうするね。おやすみ'],
    ['goodnight', 'おやすみ'],
    ['goodnight', 'うん、ありがとう。おやすみなさい'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['how_day', 'うん'],
    ['how_day', '大丈夫'],
    ['tell_temp', 'うん'],
    ['visit', 'うん'],
    ['visit', 'ありがとう'],
    ['goodnight', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day10-sore-throat')
    expect(quest.profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day10.yaml plays the chat at home at night, after day10-pair and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day10.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day10-sore-throat')
    expect(day.slots[i]).toEqual({ quest: 'day10-sore-throat', location: 'home', time: '夜' })
    const pair = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day10-pair')
    expect(pair).toBeGreaterThanOrEqual(0)
    expect(pair).toBeLessThan(i)
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
