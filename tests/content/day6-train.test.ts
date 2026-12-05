// Scripted playthrough of the real day6-train quest (content/quests/day6/train.yaml) with QuestRunner.
// Carry-over from earlier days: 改札 and 乗り換え (day5-aquarium-plan) and g-he-de-to (day5) are taught
// again here; day6_plan (day5-aquarium-plan) picks the destination wording.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day6/train.yaml', 'utf8')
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
const start = (id: string, flags: Record<string, boolean | string> = { day6_plan: 'aquarium' }) =>
  new QuestRunner({ ...quest, start: id }, fresh(flags))

describe('day6-train playthrough', () => {
  it('aquarium path: gate beeps, fare 430円, top-up, お待たせ, 5-minute delay, 途中で, no rushing for the train', () => {
    const r = new QuestRunner(quest, fresh({ day6_plan: 'aquarium' }))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('greet', () => r.choose(0))
    step('aq_today', () => r.advance())
    step('gate_beep', () => r.advance())
    step('need_charge', () => r.advance())
    step('fare_board', () => r.advance())
    step('fare_aq', () => {
      expect(r.submit('380円')).toEqual({ correct: false })
      expect(r.submit('430円')).toEqual({ correct: true })
    })
    step('charge_screen', () => r.advance())
    step('charge_amount', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('1000円')).toEqual({ correct: true })
    })
    step('charged', () => r.advance())
    step('back', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('お待たせ！')).toEqual({ correct: true })
    })
    step('platform_board', () => r.advance())
    step('delay_ask', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('5分遅れてるって')).toEqual({ correct: true })
    })
    step('delay_ok', () => r.advance())
    step('on_train', () => r.advance())
    step('kairo', () => r.choose(0))
    step('central', () => r.advance())
    step('announce', () => r.advance())
    step('rush', () => r.choose(0))
    step('next_train', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:改札', // carried over from day5-aquarium-plan
        'word:乗り換え', // carried over from day5-aquarium-plan
        'word:残高',
        'word:券売機',
        'word:往復',
        'word:遅れる',
        'word:駆け込み乗車',
        'grammar:g-tochuu',
        'grammar:g-he-de-to', // carried over from day5-aquarium-plan
      ]),
    )
  })

  it('zoo path: the panda cub from the news, fare 380円 to 動物園前', () => {
    const r = new QuestRunner(quest, fresh({ day6_plan: 'zoo' }))
    r.advance() // arrive
    r.choose(1) // greet
    expect(nodeOf(r)).toBe('zoo_today')
    expect(lineOf('zoo_today').text.raw).toContain('パンダの赤ちゃん')
    r.advance()
    r.advance() // gate_beep
    r.advance() // need_charge
    r.advance() // fare_board
    expect(nodeOf(r)).toBe('fare_zoo')
    expect(r.submit('430円')).toEqual({ correct: false })
    expect(r.submit('片道380円')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('charge_screen')
  })

  it('the fare board shows both fares; the destinations follow day 5 (中央駅, 水族館前, 動物園前)', () => {
    const board = lineOf('fare_board')
    expect(board.style).toBe('document')
    for (const s of ['中央駅', '水族館前', '４３０円', '動物園前', '３８０円']) expect(board.text.raw).toContain(s)
    const delay = lineOf('platform_board')
    expect(delay.style).toBe('document')
    expect(delay.text.raw).toContain('信号確認のため')
    expect(delay.text.raw).toContain('約５分')
  })

  it('rushing for the closing doors is the etiquette slip, shown once', () => {
    const r = start('rush')
    r.choose(1)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('rush_again')
    const again = r.view()
    if (again.kind !== 'choice') throw new Error('expected a choice')
    expect(again.options).toHaveLength(2)
    r.choose(1)
    expect(nodeOf(r)).toBe('next_train')
    const c = quest.nodes.rush
    if (c?.type !== 'choice') throw new Error('rush is not a choice')
    expect(c.options[1]?.etiquette).toBeDefined()
    expect(c.options[0]?.etiquette).toBeUndefined()
    expect(c.options[2]?.etiquette).toBeUndefined()
  })

  it('乗り換えの途中で: the target grammar sits in the text of the line that teaches it', () => {
    const k = quest.nodes.kairo
    if (k?.type !== 'choice') throw new Error('kairo is not a choice')
    expect(k.text?.raw).toContain('乗り換えの途中で')
    expect(k.options.some((o) => o.text.raw.includes('来る途中で、体が冷えちゃった'))).toBe(true)
  })

  for (const id of ['fare_aq', 'charge_amount', 'back', 'delay_ask']) {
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
    ['fare_aq', '４３０円'],
    ['fare_aq', 'よんひゃくさんじゅうえん'],
    ['fare_aq', '片道430円かな'],
    ['charge_amount', '2,000円'],
    ['charge_amount', '二千円にしよう'],
    ['charge_amount', 'せんえんチャージする'],
    ['charge_amount', '一万円'],
    ['back', 'ごめん、お待たせ'],
    ['back', 'うん、できたよ'],
    ['back', 'お待たせ、チャージできた'],
    ['delay_ask', '約5分遅れてる'],
    ['delay_ask', '信号確認で5分遅れてるって'],
    ['delay_ask', 'うん、5分くらい'],
    ['delay_ask', 'ごふんおくれてる'],
    ['fare_aq', '430円です'],
    ['fare_aq', 'よんひゃくさんじゅう円'],
    ['delay_ask', '５分遅れてるよ'],
    ['delay_ask', '約5分遅れています'],
    ['charge_amount', '1000円分チャージ'],
    ['charge_amount', '2千円でいいや'],
    ['back', 'ただいま、お待たせ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['fare_aq', 'うん'],
    ['fare_aq', '380円'],
    ['charge_amount', 'はい'],
    ['back', 'うん'],
    ['back', 'はい'],
    ['back', 'ただいま'],
    ['delay_ask', 'うん'],
    ['delay_ask', '遅れてる'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day6-train')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day6.yaml plays the train at the station in the morning, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day6.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day6-train')
    expect(i).toBe(0)
    expect(day.slots[i]).toEqual({ quest: 'day6-train', location: 'station', time: '朝' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
