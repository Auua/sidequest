// Scripted playthrough of the real day28-mama-line quest (content/quests/day28/mama-line.yaml) with QuestRunner.
// Day 28 night: the family LINE. 母's opener names the day from return_day; 父 asks いつ頃着きますか (the time per
// return_day); the pickup per dad_pickup; いつ来るの？ about the cousins; なんでもいい is the slip (homecoming_dinner).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day28/mama-line.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 28,
  completedToday: [],
  taughtToday: [],
  flags,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineText = (id: string): string => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day28-mama-line playthrough', () => {
  it('return_day 29, dad_pickup: 二時十分, 父 at the 改札, いつ来るの, 肉じゃが', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 29, dad_pickup: true }))
    walk(r, ['open_29'])
    expect(nodeOf(r)).toBe('ready')
    r.choose(0)
    walk(r, ['mama_snow'])
    expect(nodeOf(r)).toBe('ask_when')
    expect(r.submit('うん')).toEqual({ correct: false })
    expect(r.submit('十時四十分')).toEqual({ correct: false })
    expect(r.submit('二時十分に着くよ')).toEqual({ correct: true })
    walk(r, ['pickup_dad', 'cousins'])
    expect(nodeOf(r)).toBe('cousins_q')
    expect(r.submit('そうなんだ')).toEqual({ correct: false })
    expect(r.submit('いつ来るの？')).toEqual({ correct: true })
    walk(r, ['cousins_when'])
    expect(nodeOf(r)).toBe('food')
    r.choose(0)
    expect(r.state.flags.homecoming_dinner).toBe('nikujaga')
    walk(r, ['food_nikujaga', 'dad_bye'])
    expect(nodeOf(r)).toBe('bye')
    r.choose(0)
    expect(r.view().kind).toBe('end')

    const words = r.state.taughtToday.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(16)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(r.state.taughtToday).toEqual(expect.arrayContaining(['grammar:g-itsu', 'grammar:g-kitto-tabun', 'grammar:g-te-oku']))
  })

  it('return_day 28: tomorrow after 仕事納め, 十時四十分; no pickup → message 母 from the station', () => {
    const r = new QuestRunner(quest, fresh({ return_day: 28, dad_pickup: false }))
    walk(r, ['open_28'])
    expect(lineText('open_28')).toContain('仕事納め')
    r.choose(1)
    walk(r, ['mama_snow'])
    expect(nodeOf(r)).toBe('ask_when_28')
    expect(r.submit('二時十分')).toEqual({ correct: false })
    expect(r.submit('夜の十時四十分に着く')).toEqual({ correct: true })
    walk(r, ['pickup_call'])
    expect(nodeOf(r)).toBe('cousins')
  })

  it('the opener names the day: 30／31 the date, 29 and unset 明後日; unset dad_pickup → pickup_call', () => {
    for (const [flags, want, ask] of [
      [{ return_day: 30 }, 'open_30', 'ask_when'],
      [{ return_day: 31 }, 'open_31', 'ask_when'],
      [{ return_day: 29 }, 'open_29', 'ask_when'],
      [{}, 'open_29', 'ask_when'],
      [{ return_day: 28 }, 'open_28', 'ask_when_28'],
    ] as const) {
      const r = new QuestRunner(quest, fresh(flags))
      expect(nodeOf(r), JSON.stringify(flags)).toBe(want)
      r.advance()
      r.choose(0)
      r.advance()
      expect(nodeOf(r), JSON.stringify(flags)).toBe(ask)
    }
    expect(lineText('open_30')).toContain('三十日')
    expect(lineText('open_31')).toContain('三十一日')
    expect(lineText('open_29')).toContain('明後日')
    const r = start('ask_when')
    expect(r.submit('二時過ぎ')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('pickup_call')
  })

  it('slip: なんでもいい gets a note, then only the two dishes; 鍋 sets homecoming_dinner nabe', () => {
    const r = start('food')
    expect(choiceOf('food').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('food_again')
    const again = choiceOf('food_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('なんでも'))).toBe(false)
    r.choose(1)
    expect(r.state.flags.homecoming_dinner).toBe('nabe')
    walk(r, ['food_nabe', 'dad_bye'])
    r.choose(1)
    expect(r.view().kind).toBe('end')
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['ask_when', 'pickup_call'],
      ['ask_when_28', 'pickup_call'],
      ['cousins_q', 'cousins_when'],
    ] as const) {
      for (const a of inputOf(id).accept) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start(id)
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([
    ['ask_when', '2時10分に着く'],
    ['ask_when', '14時10分'],
    ['ask_when', 'お昼過ぎ'],
    ['ask_when', '十一時の新幹線で、二時十分に着く'],
    ['ask_when_28', '22時40分'],
    ['ask_when_28', '十一時前'],
    ['cousins_q', 'いつ？'],
    ['cousins_q', '何日に来るの'],
    ['cousins_q', 'いとこたちはいつ来る？'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_when', '三時'],
    ['ask_when_28', '二時十分'],
    ['cousins_q', 'うん'],
    ['cousins_q', '誰が来るの'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day28-mama-line')
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 120000)

  it('day28.yaml: sato-away 朝, packing 昼, mama-line 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day28.yaml', 'utf8'))
    expect(day.slots).toEqual([
      { quest: 'day28-sato-away', location: 'home', time: '朝' },
      { quest: 'day28-packing', location: 'home', time: '昼' },
      { quest: 'day28-mama-line', location: 'home', time: '夜' },
      { review: true, location: 'home', time: '夜' },
    ])
  })
})
