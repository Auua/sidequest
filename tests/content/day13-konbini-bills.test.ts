// Scripted playthrough of the real day13-konbini-bills quest (content/quests/day13/konbini-bills.yaml) with QuestRunner.
// Carry-over from earlier days: 咳 (day10-sore-throat / day11-clinic), 現金 (day1-konbini), 体調 (day11-call-in-sick)
// and 無理 (day10-sore-throat) are taught again here; g-futsuu-gimon (day7-mama-line) is carried over too.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day13/konbini-bills.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 13,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day13-konbini-bills playthrough', () => {
  it('main path: the walk, 母 (外に出られるようになった), a question back, mask on, the slip, cash, the clerk', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('recover', () => r.advance())
    step('walk', () => r.advance())
    step('phone', () => r.advance())
    step('mom_ask', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('うん、熱も下がって、外に出られるようになったよ')).toEqual({ correct: true })
    })
    step('mom_good', () => r.advance())
    step('ask_back', () => r.choose(1))
    step('mom_sake', () => r.advance())
    step('mom_end', () => r.advance())
    step('door', () => r.choose(0))
    step('slip_intro', () => r.advance())
    step('doc', () => r.advance())
    step('ask_pay', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // names nothing
      expect(r.submit('これ、お願いします')).toEqual({ correct: true })
    })
    step('scan', () => r.advance())
    step('pay', () => r.choose(0))
    step('azukari', () => r.advance())
    step('paid', () => r.advance())
    step('receipt', () => r.advance())
    step('smalltalk', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('はい、でも、ご飯も食べられるようになりました')).toEqual({ correct: true })
    })
    step('clerk_reply', () => r.advance())
    step('leave', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:咳', // carried over from day10-sore-throat / day11-clinic
        'word:体調', // carried over from day11-call-in-sick
        'word:無理', // carried over from day10-sore-throat
        'word:払込票',
        'word:バーコード',
        'word:受領証',
        'grammar:g-you-ni-naru',
        'grammar:g-futsuu-gimon', // carried over from day7-mama-line
      ]),
    )
    expect(taught).not.toContain('word:現金') // only on the IC-card path
  })

  it('skipping the mask is the etiquette slip, shown once; door_again offers only the two mask options', () => {
    const r = start('door')
    r.choose(2)
    expect(r.view().kind).not.toBe('choice')
    r.advance()
    expect(nodeOf(r)).toBe('door_again')
    const again = quest.nodes.door_again
    const first = quest.nodes.door
    if (again?.type !== 'choice' || first?.type !== 'choice') throw new Error('expected choices')
    expect(first.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('slip_intro')
  })

  it('offering the IC card: the clerk says cash only, she pays with a 5,000-yen note', () => {
    const r = start('pay')
    r.choose(1)
    expect(nodeOf(r)).toBe('cash_only')
    r.advance()
    expect(nodeOf(r)).toBe('cash_pay')
    r.advance()
    expect(nodeOf(r)).toBe('azukari')
    r.advance()
    expect(nodeOf(r)).toBe('paid')
    expect(r.state.taughtToday).toContain('word:現金') // carried over from day1-konbini
  })

  it.each([
    ['mom_ask', '熱は下がったよ', 'mom_echo', 'ask_back'],
    ['mom_ask', 'うん、ちゃんと食べてるよ', 'mom_echo', 'ask_back'],
    ['mom_ask', 'もう大丈夫だよ', 'mom_echo', 'ask_back'],
    ['mom_ask', '平気だよ', 'mom_echo', 'ask_back'],
    ['mom_ask', 'うん、下がったよ', 'mom_echo', 'ask_back'],
    ['mom_ask', 'うん、もう外に出られるよ', 'mom_echo', 'ask_back'],
  ])('%s: %s goes to %s, then %s', (id, answer, node, after) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    r.advance()
    expect(nodeOf(r)).toBe(after)
  })

  it.each([
    [0, 'mom_snow'],
    [1, 'mom_sake'],
    [2, 'mom_fine'],
  ])('ask_back option %i goes to %s, then mom_end and on to the konbini door', (i, node) => {
    const r = start('ask_back')
    r.choose(i)
    expect(nodeOf(r)).toBe(node)
    r.advance()
    expect(nodeOf(r)).toBe('mom_end')
    r.advance()
    expect(nodeOf(r)).toBe('door')
  })

  it.each([
    ['ask_pay', 'お願いします'], // said while handing the slip over
    ['ask_pay', 'すみません、支払いをお願いします'],
    ['ask_pay', 'これを払いたいんですが'],
    ['ask_pay', 'これ、払えますか'],
    ['ask_pay', 'この払込票をお願いします'],
    ['ask_pay', 'しはらいおねがいします'],
    ['smalltalk', 'はい、でももうだいぶ良くなりました'],
    ['smalltalk', 'ええ、ちょっと風邪をひいてしまって'],
    ['smalltalk', '熱は下がりました'],
    ['smalltalk', 'おかげさまで、だいぶ良くなりました'],
    ['smalltalk', 'はい、もう大丈夫です。ありがとうございます'],
    ['smalltalk', 'はい、でも、もうだいぶいいです'],
    ['smalltalk', 'もう治りました'],
    ['smalltalk', 'はい、咳はまだ出ますけど、もう大丈夫です'],
    ['smalltalk', 'ええ、そうなんです'],
    ['ask_pay', 'これの支払いをお願いできますか'],
    ['mom_ask', 'もう外に出られるようになったよ'],
    ['mom_ask', '熱も下がったし、外にも出られるようになったよ'],
    ['mom_ask', '咳はまだ出るけど、ご飯も食べられるようになったよ'],
    ['mom_ask', 'うん、普通に食べられるようになったよ'],
    ['mom_ask', '熱は下がったよ。ご飯も食べられるようになったよ'],
    ['mom_ask', 'うん、食べれるようになったよ'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_pay', 'はい'],
    ['smalltalk', 'はい'],
    ['mom_ask', 'うん'],
    ['smalltalk', 'おかげさまで、風邪です'], // おかげさまで introduces good news only
    ['smalltalk', 'はい、風邪です。風邪でした'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day13-konbini-bills')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day13.yaml has the konbini (昼) as the first slot, before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day13.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day13-konbini-bills', location: 'konbini', time: '昼' })
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
