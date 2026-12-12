// Scripted playthrough of the real day11-pharmacy quest (content/quests/day11/pharmacy.yaml) with QuestRunner.
// Carry-over from earlier days: 処方箋, 薬局, 会計, お大事に (day11-clinic) and 無理 (day10-sore-throat) are taught again
// here; the target grammar g-naide-kudasai (day8-earthquake) and g-toori-ni (day7-nikujaga) is carried over too.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day11/pharmacy.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 11,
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

describe('day11-pharmacy playthrough', () => {
  it('main path: no お薬手帳, no allergies, the explanation, not eating much, no driving, no questions, thanks, 母', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('enter', () => r.advance())
    step('techou', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // she has none (enter says so)
      expect(r.submit('いいえ、持っていません')).toEqual({ correct: true })
    })
    step('techou_new', () => r.advance())
    step('allergy', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('特にありません')).toEqual({ correct: true })
    })
    step('wait', () => r.advance())
    step('explain', () => r.choose(0))
    step('rx_sheet', () => r.advance())
    step('explain_meds', () => r.advance())
    step('meal', () => {
      expect(r.submit('あまり食べられていません')).toEqual({ correct: true })
    })
    step('meal_tip', () => r.advance())
    step('drive', () => {
      expect(r.submit('いいえ、しません')).toEqual({ correct: true })
    })
    step('drive_no', () => r.advance())
    step('questions', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // neither asks nor answers
      expect(r.submit('特にありません')).toEqual({ correct: true })
    })
    step('pay', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ありがとうございました')).toEqual({ correct: true })
    })
    step('outside', () => r.advance())
    step('mom_sake', () => r.advance())
    step('told', () => r.advance())
    step('mom_ask', () => {
      expect(r.submit('うん')).toEqual({ correct: false })
      expect(r.submit('うん、言われたとおりに飲むね')).toEqual({ correct: true })
    })
    step('mom_end', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:処方箋', // carried over from day11-clinic
        'word:薬局', // carried over from day11-clinic
        'word:お大事に', // carried over from day10-sore-throat / day11-clinic
        'word:無理', // carried over from day10-sore-throat
        'word:お薬手帳',
        'word:食後',
        'word:運転',
        'grammar:g-naide-kudasai', // carried over from day8-earthquake
        'grammar:g-toori-ni', // carried over from day7-nikujaga
      ]),
    )
  })

  it('skipping the explanation is the etiquette slip, shown once; explain_again offers only the two good options', () => {
    const r = start('explain')
    r.choose(2)
    expect(r.view().kind).not.toBe('choice')
    r.advance()
    expect(nodeOf(r)).toBe('explain_again')
    const again = quest.nodes.explain_again
    const first = quest.nodes.explain
    if (again?.type !== 'choice' || first?.type !== 'choice') throw new Error('expected choices')
    expect(first.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('sit')
    r.advance()
    expect(nodeOf(r)).toBe('rx_sheet')
  })

  it.each([
    ['meal', 'はい、食べています', 'meal_ok', 'drive'],
    ['drive', 'ときどき運転します', 'drive_yes', 'questions'],
    ['questions', 'お酒は飲んでもいいですか', 'q_alcohol', 'pay'],
    ['questions', '食後っていつですか', 'q_shokugo', 'pay'],
    ['questions', 'どのくらいで効きますか', 'q_effect', 'pay'],
    ['questions', 'どのくらいできくんですか', 'q_effect', 'pay'], // kana きく = 効く here
    ['questions', '熱が下がったら、やめてもいいですか', 'q_stop', 'pay'],
    ['questions', '飲み忘れたらどうしたらいいですか', 'q_missed', 'pay'],
    ['meal', 'おかゆなら食べられます', 'meal_ok', 'drive'],
    ['mom_ask', 'うん、ちゃんと飲むよ', 'mom_echo', 'mom_end'],
  ])('%s: %s goes to %s, then %s', (id, answer, node, after) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    r.advance()
    expect(nodeOf(r)).toBe(after)
  })

  it.each([
    ['techou', '持ってないです'],
    ['techou', 'すみません、持っていないので、作ってもらえますか'],
    ['techou', 'もっていません'],
    ['allergy', 'どちらもありません'],
    ['allergy', 'いいえ、ないです'],
    ['meal', 'のどが痛くて、あまり食べられません'],
    ['meal', '食欲がないです'],
    ['drive', '運転しません'],
    ['drive', '車は持っていません'],
    ['questions', '大丈夫です。ありがとうございます'],
    ['questions', 'わかりました'],
    ['pay', 'はい、ありがとうございます'],
    ['mom_ask', '説明書のとおりに飲むよ'],
    ['mom_ask', 'もらったよ。言われたとおりに飲むね'],
    ['questions', '特に質問はありません'],
    ['questions', '特にないです。ありがとうございました'],
    ['meal', 'あまり食べられないです'],
    ['techou', '持っていないです。作ってもらえますか'],
    ['drive', '免許がないので、しません'],
    ['allergy', 'ほかの薬は飲んでいません'],
    ['pay', 'ありがとうございます。お世話になりました'],
    ['mom_ask', 'うん、大丈夫。言われたとおりに飲むね'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['techou', 'はい'],
    ['techou', '忘れました'], // she has none (enter says so)
    ['allergy', 'はい'],
    ['questions', 'はい'],
    ['pay', 'はい'],
    ['mom_ask', 'うん'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day11-pharmacy')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day11.yaml has the pharmacy at the station (away: pharmacy, 昼) after the clinic and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day11.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day11-pharmacy')
    expect(day.slots[i]).toEqual({ quest: 'day11-pharmacy', location: 'station', time: '昼', away: 'pharmacy' })
    expect(i).toBeGreaterThan(day.slots.findIndex((s) => 'quest' in s && s.quest === 'day11-clinic'))
    expect(i).toBe(day.slots.length - 2)
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
