// Scripted playthrough of the real day2-parcel quest (content/quests/day2/parcel.yaml) with QuestRunner.
// Carry-over from Day 1: 行ってらっしゃい (taught in day1-morning) is taught again here, and the
// 佐藤さん branches read the `sato` relationship that day1-morning builds up.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day2/parcel.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (sato = 0): StoryState => ({
  day: 2,
  completedToday: [],
  taughtToday: [],
  flags: { greeted_sato: sato > 0, took_out_rubbish: true },
  relationships: sato ? { sato } : {},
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

describe('day2-parcel playthrough', () => {
  it('warm path (sato 2 from day 1): reads the slip, accepts the offer, books today 19–21', () => {
    const r = new QuestRunner(quest, fresh(2))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('mailbox', () => r.advance())
    step('notice', () => r.advance())
    step('slip', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('check_time', () => r.choose(1)) // 21時: feedback, back to the choice
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    step('check_time', () => r.choose(0))
    step('sato_meet', () => r.advance())
    step('sato_warm', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'sato' })
      r.advance()
    })
    step('sato_parcel', () => r.choose(0))
    step('sato_offer', () => r.choose(0))
    step('sato_offer_yes', () => r.advance())
    step('sato_bye', () => expect(r.submit('行ってきます')).toEqual({ correct: true }))
    step('walk_call', () => r.advance())
    step('op_hello', () => r.choose(0))
    step('ask_number', () => r.choose(0))
    step('ask_day', () => {
      expect(r.submit('来週')).toEqual({ correct: false })
      expect(r.submit('今日でお願いします')).toEqual({ correct: true })
    })
    step('ask_time', () => {
      expect(r.submit('午前中')).toEqual({ correct: false })
      expect(r.submit('19時から21時でお願いします')).toEqual({ correct: true })
    })
    step('confirm_today', () => r.advance())
    step('op_more', () => r.choose(0))
    step('hangup', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ sato_keeps_parcels: true, booked_redelivery: true })
    expect(r.state.relationships.sato).toBe(3)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:不在票',
        'word:再配達',
        'word:時間帯',
        'word:預かる',
        'word:行ってらっしゃい', // carried over from day1-morning
        'grammar:g-made-ni',
        'grammar:g-te-shimau',
      ]),
    )
  })

  it('plain path (no day-1 relationship): greets first, no offer, books tomorrow', () => {
    const r = new QuestRunner({ ...quest, start: 'sato_meet' }, fresh(0))
    r.advance() // sato_meet
    expect(nodeOf(r)).toBe('sato_plain')
    r.choose(2) // walks past without a word: etiquette, back to the choice
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    r.choose(1) // plain おはようございます: no relationship change
    expect(nodeOf(r)).toBe('sato_parcel')
    r.choose(1) // "you could have taken it in": etiquette
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('sato_bye') // relationship < 2: no offer
    expect(r.submit('いってきます')).toEqual({ correct: true })
    r.advance() // walk_call
    r.choose(2) // 荷物、もう一回持ってきて: etiquette
    r.advance()
    r.choose(1)
    r.choose(1) // the centre's phone number: feedback
    r.advance()
    r.choose(0)
    expect(r.submit('明日でお願いします')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('op_tomorrow')
    r.advance()
    expect(r.submit('７時から９時')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('confirm_tomorrow')
    r.advance()
    r.choose(2) // casual to a stranger: etiquette
    r.advance()
    r.choose(1)
    r.advance() // hangup
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toMatchObject({ redelivery_tomorrow: true, booked_redelivery: true })
    expect(r.state.flags.sato_keeps_parcels).toBeUndefined()
  })

  it('a polite thank-you lifts sato from 1 to 2 and unlocks the offer', () => {
    const r = new QuestRunner({ ...quest, start: 'sato_meet' }, fresh(1))
    r.advance()
    r.choose(0) // thanks for yesterday: +1
    r.choose(0)
    expect(nodeOf(r)).toBe('sato_offer')
    r.choose(1) // polite decline
    expect(nodeOf(r)).toBe('sato_bye')
  })

  it.each(['今日', '本日です', '今日中にお願いします', 'きょうでおねがいします', '今日の夜でお願いします', '今日にしてください', 'はい、今日でお願いします', '今日でいいです', '今日でお願いできますか'])('ask_day accepts %s', (a) => {
    const r = new QuestRunner({ ...quest, start: 'ask_day' }, fresh())
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ask_time')
  })

  it.each(['19時から21時', '19〜21時でお願いします', '夜７時から９時でお願いします', '19時～21時で', '19時から21時の間でお願いいたします', '１９時から２１時にお願いします', '19時から21時の間にお願いします', 'はい、19時から21時でお願いします', '夜でお願いします', '夜の時間帯で', '19時から21時にしてください', '19時から21時でお願いできますか'])('ask_time accepts %s', (a) => {
    const r = new QuestRunner({ ...quest, start: 'ask_time' }, fresh())
    expect(r.submit(a)).toEqual({ correct: true })
  })

  it.each([
    ['今日の１９時から２１時でお願いします', 'confirm_today'],
    ['本日の19時から21時にお願いいたします', 'confirm_today'],
    ['明日の19時から21時でお願いします', 'op_tomorrow_slot'],
  ])('ask_day takes day and slot in one answer: %s → %s', (a, node) => {
    const r = new QuestRunner({ ...quest, start: 'ask_day' }, fresh())
    expect(r.submit(a)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    if (node === 'op_tomorrow_slot') {
      r.advance()
      expect(nodeOf(r)).toBe('confirm_tomorrow')
      expect(r.state.flags.redelivery_tomorrow).toBe(true)
    }
  })

  it.each(['じゃあ、行ってきます', 'それでは行ってきます'])('sato_bye accepts %s', (a) => {
    const r = new QuestRunner({ ...quest, start: 'sato_bye' }, fresh())
    expect(r.submit(a)).toEqual({ correct: true })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day2-parcel')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day2.yaml is Tuesday and starts with the parcel at home in the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day2.yaml', 'utf8'))
    expect(day).toMatchObject({ day: 2, title: '二日目', weekday: '火曜日' })
    expect(day.slots[0]).toEqual({ quest: 'day2-parcel', location: 'home', time: '朝' })
  })
})
