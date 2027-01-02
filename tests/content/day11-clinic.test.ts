// Scripted playthrough of the real day11-clinic quest (content/quests/day11/clinic.yaml) with QuestRunner.
// Carry-over from earlier days: 熱, のど, お大事に (day10-sore-throat), 頭 (day11-call-in-sick) and 風邪 are taught
// again here; the target grammar g-toki and g-tara-ii-desuka is new. The body map (point nodes) is used twice.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day11/clinic.yaml', 'utf8')
let quest: CompiledQuest
let questMF: CompiledQuest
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
  questMF = await compileFixture(SRC, 'm-f')
}, 120000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day11-clinic playthrough', () => {
  it('main path: mask, reception, 問診票, いつから, the body map, 寝るとき, negative flu test, 何日ぐらい休んだらいいですか, report', () => {
    const r = new QuestRunner(quest, fresh())
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.choose(0))
    step('reception', () => {
      expect(r.submit('こんにちは')).toEqual({ correct: false })
      expect(r.submit('初めてなんですが、熱があって、のどが痛いんです')).toEqual({ correct: true })
    })
    step('card', () => r.advance())
    step('monshin', () => r.advance())
    step('form', () => r.advance())
    step('form_symptom', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('熱、のどの痛み、頭痛')).toEqual({ correct: true })
    })
    step('form_temp', () => {
      expect(r.submit('あります')).toEqual({ correct: false }) // the form asks 何度
      expect(r.submit('38.4度')).toEqual({ correct: true })
    })
    step('called', () => r.advance())
    step('since', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('昨日の昼からです')).toEqual({ correct: true })
    })
    step('point_throat', () => {
      expect(r.submitPoint('stomach')).toEqual({ correct: false })
      expect(r.submitPoint('throat')).toEqual({ correct: true })
    })
    step('open_mouth', () => r.advance())
    step('point_more', () => {
      expect(r.submitPoint('throat')).toEqual({ correct: false }) // "anywhere else?"
      expect(r.submitPoint('head')).toEqual({ correct: true })
    })
    step('cough', () => {
      expect(r.submit('はい')).toEqual({ correct: false }) // the question is どんなとき
      expect(r.submit('寝るとき、咳が出ます')).toEqual({ correct: true })
    })
    step('cough_reply', () => r.advance())
    step('test', () => r.advance())
    step('wait', () => r.advance())
    step('result', () => r.advance())
    step('ask_rest', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('何日ぐらい休んだらいいですか')).toEqual({ correct: true })
    })
    step('rest', () => r.advance())
    step('rx', () => r.advance())
    step('thank_doc', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('ありがとうございました')).toEqual({ correct: true })
    })
    step('pay', () => r.advance())
    step('report', () => {
      expect(r.submit('お疲れ様です')).toEqual({ correct: false })
      expect(r.submit('お疲れ様です。インフルエンザではありませんでした')).toEqual({ correct: true })
    })
    step('end_line', () => r.advance())
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:熱', // carried over from day10-sore-throat / day11-call-in-sick
        'word:のど', // carried over from day10-sore-throat
        'word:頭', // carried over from day11-call-in-sick
        'word:お大事に', // carried over from day10-sore-throat
        'word:問診票',
        'word:保険証',
        'word:陰性',
        'grammar:g-toki',
        'grammar:g-tara-ii-desuka',
      ]),
    )
  })

  it('going in without a mask is the etiquette slip, shown once; mask_again offers only the two good options', () => {
    const r = new QuestRunner(quest, fresh())
    r.choose(2)
    expect(r.view().kind).not.toBe('choice')
    r.advance()
    expect(nodeOf(r)).toBe('mask_again')
    const again = quest.nodes.mask_again
    const first = quest.nodes.arrive
    if (again?.type !== 'choice' || first?.type !== 'choice') throw new Error('expected choices')
    expect(first.options.map((o) => Boolean(o.etiquette))).toEqual([false, false, true])
    expect(again.options).toHaveLength(2)
    expect(again.options.some((o) => o.etiquette)).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('reception')
  })

  it('a symptom list without the throat goes to form_more (she adds it), then form_temp', () => {
    const r = start('form_symptom')
    expect(r.submit('熱')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('form_more')
    r.advance()
    expect(nodeOf(r)).toBe('form_temp')
  })

  it('"hardly any cough" goes to cough_none, then the test', () => {
    const r = start('cough')
    expect(r.submit('咳はあまり出ません')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('cough_none')
    r.advance()
    expect(nodeOf(r)).toBe('test')
  })

  it.each([
    ['お風呂に入ってもいいですか', 'bath_tip'],
    ['のどが痛いときは、どうしたらいいですか', 'throat_tip'],
    ['特にありません', 'rest'],
  ])('ask_rest: %s goes to %s, and every path reaches rest', (answer, node) => {
    const r = start('ask_rest')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(node)
    if (node !== 'rest') r.advance()
    expect(nodeOf(r)).toBe('rest')
  })

  it('arrive shows the bedtime cough that the cough answer relies on', () => {
    const n = quest.nodes.arrive
    if (n?.type !== 'choice' || !n.text) throw new Error('expected a choice with text')
    expect(n.text.raw).toContain('寝るときに咳が出て')
  })

  it('the throat point also accepts the neck; head is the only "anywhere else"', () => {
    expect(start('point_throat').submitPoint('neck')).toEqual({ correct: true })
    expect(start('point_more').submitPoint('head')).toEqual({ correct: true })
    expect(start('point_more').submitPoint('chest')).toEqual({ correct: false })
  })

  it.each([
    ['reception', '熱があるんですが、診ていただけますか'],
    ['reception', '風邪を引いたみたいで'],
    ['reception', 'すみません、初めてなんですけど'],
    ['form_symptom', '熱、喉の痛み'],
    ['form_symptom', '熱があって、のどが痛いです'],
    ['form_temp', '３８度４分'],
    ['form_temp', 'さんじゅうはちてんよんど'],
    ['since', '昨日から'],
    ['since', 'きのうのよるからです'],
    ['cough', '夜寝る時に咳が出ます'],
    ['cough', '横になると咳が出ます'],
    ['cough', 'ねるとき'],
    ['ask_rest', '仕事は何日くらい休めばいいですか'],
    ['ask_rest', 'いつから仕事に行ってもいいですか'],
    ['ask_rest', '何日ぐらい休んだら良いですか'],
    ['ask_rest', '何日ぐらい休んだらいいでしょうか'],
    ['thank_doc', 'ありがとうございました。失礼します'],
    ['thank_doc', 'お世話になりました'],
    ['report', 'インフルエンザじゃありませんでした'],
    ['report', '検査の結果、インフルエンザは陰性でした'],
    ['report', 'お疲れさまです。インフルエンザではありませんでした。のどの風邪でした'],
    ['reception', '熱があって来ました'],
    ['reception', '昨日から熱があって'],
    ['ask_rest', 'どれぐらい休んだらいいでしょうか'],
    ['ask_rest', '何日ぐらい休んだらよろしいですか'],
    ['ask_rest', '何日ぐらい休んだ方がいいですか'],
    ['since', '昨日のお昼ぐらいからです'],
    ['since', '昨日の夜から痛いです'],
    ['form_symptom', 'のどの痛み、頭痛、熱'],
    ['cough', '寝るときと朝起きたとき'],
    ['form_temp', '三十八度四分'],
    ['report', 'お疲れ様です。風邪だそうです'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['reception', 'はい'],
    ['form_symptom', 'ない'],
    ['form_temp', 'ある'],
    ['since', '今朝から'], // the throat hurt yesterday (day10)
    ['cough', 'はい'],
    ['ask_rest', 'はい'],
    ['thank_doc', 'はい'],
    ['report', 'はい'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('on m-f there is no ハルト in the end line; on f-m she plans to tell him', () => {
    const mf = questMF.nodes.end_line
    const fm = quest.nodes.end_line
    if (mf?.type !== 'line' || fm?.type !== 'line') throw new Error('expected lines')
    expect(mf.text.raw).not.toContain('ハルト')
    expect(fm.text.raw).toContain('ハルト')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day11-clinic')
    expect(quest.profiles).toEqual([...ALL_PROFILES])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.filter((n) => n.type === 'point')).toHaveLength(2)
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
  }, 120000)

  it('day11.yaml has the clinic at the station (away: clinic, 昼) after the call and before the review slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day11.yaml', 'utf8'))
    const i = day.slots.findIndex((s) => 'quest' in s && s.quest === 'day11-clinic')
    expect(day.slots[i]).toEqual({ quest: 'day11-clinic', location: 'station', time: '昼', away: 'clinic' })
    expect(i).toBeGreaterThan(day.slots.findIndex((s) => 'quest' in s && s.quest === 'day11-call-in-sick'))
    expect(day.slots.at(-1)).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
