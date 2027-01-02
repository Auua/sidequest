// Scripted playthrough of the real day8-earthquake quest (content/quests/day8/earthquake.yaml) with QuestRunner.
// Carry-over from earlier days: 廊下 (day3-noise), 現金 (day5-sato-burglary) and g-te-oku (day3-family-line) are
// taught again here; 山口さん is the neighbour from day3-noise. The scene matches the day-8 news (5時ごろ, 震度3).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day8/earthquake.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 8,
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day8-earthquake playthrough', () => {
  it('good path: protect your head, greet politely, warn about the lift, plan the kit with 〜ておこう', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('shake', () => r.advance())
    step('protect', () => r.choose(0))
    step('stopped', () => r.advance())
    step('alert', () => {
      expect(r.view()).toMatchObject({ kind: 'line' })
      r.advance()
    })
    step('room', () => r.advance())
    step('hallway', () => r.advance())
    step('sign', () => r.advance())
    step('downstairs', () => r.advance())
    step('greet', () => r.choose(0))
    step('fine', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'yamaguchi' })
      r.advance()
    })
    step('thanks_wash', () => r.advance())
    step('outside', () => r.advance())
    step('to_lift', () => r.advance())
    step('warn', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('エレベーターは使わないでください')).toEqual({ correct: true })
    })
    step('stairs', () => r.advance())
    step('kit_ask', () => r.advance())
    step('kit_reply', () => r.choose(1))
    step('advice', () => r.advance())
    step('home_news', () => r.advance())
    step('bag', () => r.advance())
    step('checklist', () => r.advance())
    step('buy', () => expect(r.submit('電池を買っておこう')).toEqual({ correct: true }))
    step('plan', () => r.advance())
    step('last', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeLessThanOrEqual(20)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:廊下', // carried over from day3-noise
        'word:現金', // carried over from day5-sato-burglary
        'word:地震',
        'word:震度',
        'word:エレベーター',
        'word:非常持ち出し袋',
        'word:懐中電灯',
        'grammar:g-te-oku', // carried over from day3-family-line
        'grammar:g-naide-kudasai',
      ]),
    )
  })

  it('slip paths: running out mid-shake and a casual greeting each get a note, then only the right options again', () => {
    const r = new QuestRunner(quest, fresh())
    r.advance() // shake
    const protect = choiceOf('protect')
    const run = protect.options.findIndex((o) => o.etiquette)
    expect(run).toBeGreaterThanOrEqual(0)
    r.choose(run)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('protect_again')
    const again = choiceOf('protect_again')
    expect(again.options.length).toBe(2)
    expect(again.options.every((o) => !o.etiquette && o.next === 'stopped')).toBe(true)
    r.choose(1)
    for (const id of ['stopped', 'alert', 'room', 'hallway', 'sign', 'downstairs']) {
      expect(nodeOf(r)).toBe(id)
      r.advance()
    }
    const greet = choiceOf('greet')
    const casual = greet.options.findIndex((o) => o.etiquette)
    expect(greet.options[casual]?.text.raw).toContain('けがしてない')
    r.choose(casual)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('greet_again')
    const greetAgain = choiceOf('greet_again')
    expect(greetAgain.options.length).toBe(2)
    for (const o of greetAgain.options) expect(o.text.raw).toContain('上の階の')
    r.choose(1)
    expect(nodeOf(r)).toBe('fine')
  })

  it.each(['タオル', '現金', '電池と充電器', '電池を買わなきゃ', '電池を買っていこう'])('buy branches %s to model', (answer) => {
    const r = start('buy')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('model')
  })

  it('buy: a bare item name branches to the line that models 〜ておこう, then the same ending', () => {
    const r = start('buy')
    expect(r.submit('でんち')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('model')
    r.advance()
    expect(nodeOf(r)).toBe('last')
    r.advance()
    expect(r.view().kind).toBe('end')
  })

  it('warn and buy: every answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [['warn', 'stairs'], ['buy', 'plan']] as const) {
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
    'エレベーターを使わないでください',
    'あ、山口さん、エレベーターは使わないでください',
    'エレベーターは使わないでくださいって書いてありましたよ',
    'すみません、今はエレベーターを使わないでください',
    'エレベーターは使わないほうがいいですよ',
    '待ってください、エレベーターは使わないでくださいね',
    '階段を使ってください',
    'エレベーターには乗らないでください',
    'エレベーターは止まっているかもしれませんよ',
    'エレベーター使わないでください',
    'エレベーターは使わないでくださいって書いてありますよ',
    'エレベーターは使っちゃだめですよ',
    '階段を使ったほうがいいですよ',
    'えれべーたーはつかわないでください',
  ])('warn accepts %s', (answer) => {
    expect(start('warn').submit(answer)).toEqual({ correct: true })
  })

  it.each(['はい', '待ってください', 'エレベーター', 'あ、山口さん', '大丈夫です'])('warn rejects %s', (answer) => {
    expect(start('warn').submit(answer)).toEqual({ correct: false })
  })

  it.each(['電池を買っておこう', 'まず水と食べ物を買っておこう', '充電器を買っておきます', '現金を入れておこう', 'じゃあ、電池を買っとこう', '電池を買っておこうかな', '電池買っておこう', '水と電池と食べ物を買っておこう', 'マスクとタオルを買っておこう'])(
    'buy accepts %s',
    (answer) => {
      expect(start('buy').submit(answer)).toEqual({ correct: true })
    },
  )

  it.each(['はい', 'うん', '懐中電灯'])('buy rejects %s', (answer) => {
    expect(start('buy').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day8-earthquake')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day8.yaml is Monday and opens with the earthquake at home in the morning, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day8.yaml', 'utf8'))
    expect(day).toMatchObject({ day: 8, title: '八日目', weekday: '月曜日' })
    expect(day.slots[0]).toEqual({ quest: 'day8-earthquake', location: 'home', time: '朝' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
