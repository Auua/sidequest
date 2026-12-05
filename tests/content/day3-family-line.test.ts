// Scripted playthrough of the real day3-family-line quest (content/quests/day3/family-line.yaml) with QuestRunner.
// Carry-over from earlier days: スタンプ (day1-line, day2-date-plan), 了解 (day2-date-plan) and 楽しみ (day1-line,
// day2-date-plan) are taught again here.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day3/family-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 3,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day3-family-line playthrough', () => {
  it('29日, お昼ごろ着く予定, 取っとくね, the お母さん slip, 母 praised, お母さんもね', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('stamp_in', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'mama' })
      r.advance()
    })
    step('plan_intro', () => r.advance())
    step('ask_when', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('29日に帰る予定だよ')).toEqual({ correct: true })
    })
    step('when_29', () => r.advance())
    step('dad_ok', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: '父' })
      r.advance()
    })
    step('arrive_q', () => r.choose(0))
    step('arrive_ok', () => r.advance())
    step('request', () => {
      expect(r.submit('はーい')).toEqual({ correct: false }) // skips the 〜とく being drilled
      expect(r.submit('わかった、予約しとくね')).toEqual({ correct: true })
    })
    step('stay_q', () => {
      r.choose(1) // 『お母さんに…』 to a 先輩: the uchi/soto slip
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
    })
    step('stay_q', () => r.choose(0))
    step('mom_praise', () => r.advance())
    step('close', () => {
      expect(r.submit('ありがとう')).toEqual({ correct: false })
      expect(r.submit('うん、お母さんも気をつけてね')).toEqual({ correct: true })
    })
    step('stamp_out', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:スタンプ', 'word:了解', 'word:楽しみ', // carried over from day1-line / day2-date-plan
        'word:年末年始', 'word:切符', 'word:母', 'word:お母さん',
        'grammar:g-te-oku', 'grammar:g-yotei', 'grammar:g-uchi-soto-family',
      ]),
    )
  })

  it('28日 after work: 母 asks for a message from the train, 父 了解, no arrival-time question; "probably not" still gets the 母 reminder', () => {
    const r = start('ask_when')
    expect(r.submit('28日の夜かな')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('when_28')
    r.advance()
    expect(nodeOf(r)).toBe('dad_ok_28')
    r.advance()
    expect(nodeOf(r)).toBe('request')
    expect(r.submit('もう予約してあるよ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('already_booked')
    r.advance()
    r.choose(2)
    expect(nodeOf(r)).toBe('mom_remind')
    r.advance()
    expect(r.submit('ママもね')).toEqual({ correct: true })
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['word:母', 'word:迎える', 'grammar:g-uchi-soto-family']))
  })

  it('time not settled yet: arrive_later asks through request_open, which has no "already booked" branch', () => {
    const r = start('arrive_q')
    r.choose(2)
    expect(nodeOf(r)).toBe('arrive_later')
    r.advance()
    expect(nodeOf(r)).toBe('request_open')
    expect(r.submit('もう取った')).toEqual({ correct: false })
    expect(r.submit('うん、買っとくね')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('stay_q')
  })

  it.each([
    ['29日', 'when_29'],
    ['12月29日かな', 'when_29'],
    ['にじゅうくにちにかえる', 'when_29'],
    ['28日、仕事終わってから', 'when_28'],
    ['30日になりそう', 'when_late_30'],
    ['ごめん、31日かな', 'when_late'],
    ['まだ決めてない', 'when_unsure'],
    ['29日に帰るつもり', 'when_29'],
    ['29日になりそう', 'when_29'],
    ['29日の夜', 'when_29'],
    ['たぶん28日のつもり', 'when_28'],
    ['31日だよ', 'when_late'],
    ['元日かな', 'when_late'],
    ['お正月に帰る', 'when_late'],
    ['1月2日かな', 'when_late'],
    ['仕事次第かな', 'when_unsure'],
    ['まだ決まってないんだ', 'when_unsure'],
  ])('ask_when: %s → %s', (answer, next) => {
    const r = start('ask_when')
    expect(r.submit(answer), answer).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it.each([
    ['29日', 29],
    ['28日、仕事終わってから', 28],
    ['30日', 30],
    ['31日だよ', 31],
    ['大晦日かな', 31],
    ['元日かな', 31],
    ['1月2日かな', 31],
  ])('ask_when: %s sets return_day %i', (answer, day) => {
    const r = start('ask_when')
    r.submit(answer)
    r.advance()
    expect(r.state.flags.return_day).toBe(day)
  })

  it('the undecided path sets no return_day', () => {
    const r = start('ask_when')
    r.submit('まだわからない')
    r.advance()
    expect(r.state.flags.return_day).toBeUndefined()
  })

  it('late and undecided paths reach the end (undecided skips 父 and the arrival question)', () => {
    let r = start('ask_when')
    r.submit('30日')
    r.advance()
    expect(nodeOf(r)).toBe('dad_ok')
    r = start('ask_when')
    r.submit('まだわからない')
    r.advance()
    expect(nodeOf(r)).toBe('request_open')
    r.submit('予約しとく')
    expect(nodeOf(r)).toBe('stay_q')
    r.choose(0)
    r.advance()
    r.submit('お母さんもね')
    r.advance()
    expect(r.view().kind).toBe('end')
  })

  for (const id of ['request', 'request_open', 'close']) {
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
    ['request', 'うん、取っとく'],
    ['request', '了解、早めに予約しとくね'],
    ['request', 'とっておく'],
    ['close', 'ありがとう、お母さんも体に気をつけてね'],
    ['close', 'お母さんたちもね'],
    ['close', 'うん、気をつけるね。お母さんも暖かくしてね'],
    ['close', '母さんも気をつけてね'],
    ['close', '私も楽しみにしてる。お父さんとお母さんも気をつけてね'],
    ['request', '切符買っとくね'],
    ['request', 'もう買ったよ'],
    ['request', 'わかった、取っておくよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_when', 'はい'],
    ['request', 'はい'],
    ['request', 'わかった'],
    ['close', 'はーい'],
    ['close', '母も気をつけてね'], // the outside word, said to her own mother
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the slip and the right option read the same in English; only the slip has an etiquette note', () => {
    const c = quest.nodes.stay_q
    if (c?.type !== 'choice') throw new Error('stay_q is not a choice')
    expect(c.options[0]!.en).toBe(c.options[1]!.en)
    expect(c.options[0]!.text.raw).toContain('実家の母に')
    expect(c.options[1]!.text.raw).toContain('実家のお母さんに')
    expect(c.options.map((o) => Boolean(o.etiquette))).toEqual([false, true, false])
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day3-family-line')
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day3.yaml plays the family LINE at home in the evening, right after the ramen lunch', () => {
    const day = parseDayYaml(readFileSync('content/days/day3.yaml', 'utf8'))
    expect(day.slots[2]).toMatchObject({ quest: 'day3-ramen' })
    expect(day.slots[3]).toEqual({ quest: 'day3-family-line', location: 'home', time: '夕方' })
  })
})
