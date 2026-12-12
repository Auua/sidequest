// Scripted playthrough of the real day13-recovered quest (content/quests/day13/recovered.yaml) with QuestRunner.
// Carry-over from earlier days: 体調 (day11-call-in-sick, day12-slack), 無理 (day10-sore-throat, same sense pin), 改札 and
// 乗り換え (day5-aquarium-plan, day6-train) are taught again here; the grammar g-to-omou is carried from day6-aquarium-dinner.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day13/recovered.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 13,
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
const start = (id: string, flags: Record<string, boolean> = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))

/** Plays from the start to the node after greet_reply with the given flags. */
const toGate = (flags: Record<string, boolean>) => {
  const r = new QuestRunner(quest, fresh(flags))
  r.advance() // stamp_in
  expect(r.submit('うん、熱も下がって、だいぶ良くなったよ')).toEqual({ correct: true })
  r.advance() // glad
  r.choose(0) // today
  r.advance() // today_reply
  expect(r.submit('うん、行けると思う')).toEqual({ correct: true })
  r.advance() // monday_reply
  r.choose(0) // greet
  r.advance() // greet_reply
  return r
}

describe('day13-recovered playthrough', () => {
  it('no aquarium pending: feeling better, Monday (と思う), the greeting, a call tomorrow, おやすみ', () => {
    const r = new QuestRunner(quest, fresh({ aquarium_date: true }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('stamp_in', () => r.advance())
    step('how_feel', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('もう大丈夫だと思う')).toEqual({ correct: true })
    })
    step('glad', () => r.advance())
    step('today', () => r.choose(1))
    step('today_reply', () => r.advance())
    step('monday', () => {
      expect(r.submit('うん')).toEqual({ correct: false }) // skips the drilled と思う answer
      expect(r.submit('大丈夫だと思う')).toEqual({ correct: true })
    })
    step('monday_reply', () => r.advance())
    step('greet', () => r.choose(1))
    step('greet_reply', () => r.advance())
    step('call_offer', () => r.choose(0))
    step('call_reply', () => r.advance())
    step('goodnight', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('うん、早めに寝るね。おやすみ')).toEqual({ correct: true })
    })
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.day14_aquarium).toBeUndefined()

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:体調', // carried over from day11-call-in-sick and day12-slack
        'word:無理', // carried over from day10-sore-throat
        'grammar:g-to-omou', // carried over from day6-aquarium-dinner
      ]),
    )
    expect(taught).toEqual(expect.arrayContaining(['word:病み上がり', 'word:凍る', 'word:電話', 'word:声']))
  })

  it('aquarium_date + weekend_busy: the aquarium is on for tomorrow and sets day14_aquarium', () => {
    const r = toGate({ aquarium_date: true, weekend_busy: true })
    expect(nodeOf(r)).toBe('aq_ask')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('うん、明日は大丈夫だと思う')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('aq_yes')
    r.advance()
    expect(r.state.flags.day14_aquarium).toBe(true)
    expect(r.state.relationships.partner).toBe(1)
    expect(nodeOf(r)).toBe('aq_route')
    r.choose(0)
    expect(nodeOf(r)).toBe('goodnight')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:改札', 'word:乗り換え', 'word:駅伝']))
  })

  it('the aquarium path accepts natural yes forms; putting it off goes to the call plan without the flag', () => {
    for (const a of ['行けると思うよ', '行きたい！', 'もちろん行く', '大丈夫、行けるよ', 'いけるとおもう']) {
      const r = start('aq_ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('aq_yes')
    }
    const r = start('aq_ask')
    expect(r.submit('ごめん、まだちょっと心配だから、来週にしない？')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('aq_later')
    r.advance()
    expect(nodeOf(r)).toBe('call_offer')
    expect(r.state.flags.day14_aquarium).toBeUndefined()
  })

  it('only weekend_busy (no aquarium date) or no flags: straight to the call plan', () => {
    expect(nodeOf(toGate({ weekend_busy: true }))).toBe('call_offer')
    expect(nodeOf(toGate({}))).toBe('call_offer')
  })

  it('typed variants: better with a cough branches; Monday unsure branches; と思う in kanji and kana', () => {
    let r = start('how_feel')
    expect(r.submit('熱は下がったけど、まだ咳が出る')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cough_reply')
    r.advance()
    expect(nodeOf(r)).toBe('today')
    for (const a of ['熱は下がったよ', 'だいぶ良くなったよ、ありがとう', 'だいぶよくなった']) {
      expect(start('how_feel').submit(a), a).toEqual({ correct: true })
    }
    for (const a of ['たぶん行けると思う', 'いけるとおもう', '行けそう', 'うん、行けると思います']) {
      r = start('monday')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('monday_reply')
    }
    r = start('monday')
    expect(r.submit('うーん、まだわからない')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('monday_unsure')
    r.advance()
    expect(nodeOf(r)).toBe('greet')
  })

  it('echoes from the language review: 月曜から行けると思う, もう平気, また今度ね, ぜひ行きたい, ハルトもね、おやすみ', () => {
    let r = start('monday')
    expect(r.submit('月曜から行けると思う')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('monday_reply')
    for (const a of ['もう平気', '治ったよ', 'だいぶ良くなってきたよ']) {
      r = start('how_feel')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('glad')
    }
    r = start('how_feel')
    expect(r.submit('咳が少しあるけど大丈夫')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cough_reply')
    for (const a of ['また今度ね', 'うーん、まだやめとこうかな']) {
      r = start('aq_ask')
      expect(r.submit(a), a).toEqual({ correct: true })
      expect(nodeOf(r), a).toBe('aq_later')
    }
    r = start('aq_ask')
    expect(r.submit('ぜひ行きたい')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('aq_yes')
    for (const a of ['ハルトもね、おやすみ', 'うん、そうする。おやすみ']) {
      expect(start('goodnight').submit(a), a).toEqual({ correct: true })
    }
  })

  it('saying nothing at work on Monday is the etiquette slip, shown once', () => {
    const r = start('greet')
    r.choose(2)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(0)
    expect(nodeOf(r)).toBe('greet_reply')
  })
})
