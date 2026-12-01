// Scripted playthrough of the real day3-noise quest (content/quests/day3/noise.yaml) with QuestRunner.
// Carry-over from earlier days: ゆうべ (day1-morning), 実は (day1-line), お互い様 (day2-parcel) are taught
// again here, as is g-te-shimau (day2-parcel). The realisation line reads day2-date-plan's `date_place` flag,
// and 佐藤さん's closing line reads the `sato` relationship built on days 1–2.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day3/noise.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (sato = 0, date = false): StoryState => ({
  day: 3,
  completedToday: [],
  taughtToday: [],
  flags: date ? { date_place: 'famires', date_time: '19時' } : {},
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

describe('day3-noise playthrough', () => {
  it('good path (date set on day 2, sato 2): apologise first, promise, 佐藤さん closes the scene', () => {
    const r = new QuestRunner(quest, fresh(2, true))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('chime', () => r.advance())
    step('door', () => r.advance())
    step('hello', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: '下の階の人' })
      r.advance()
    })
    step('complaint', () => r.advance())
    step('realize_date', () => r.advance())
    step('reply', () => r.choose(0))
    step('sorry_ok', () => r.advance())
    step('promise', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('今後気をつけます')).toEqual({ correct: true })
    })
    step('after_promise', () => r.advance())
    step('resolve', () => r.advance())
    step('hallway', () => r.advance())
    step('sato_line', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'sato' })
      r.advance()
    })
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:ゆうべ', // carried over from day1-morning
        'word:実は', // carried over from day1-line
        'word:お互い様', // carried over from day2-parcel
        'word:申し訳ない',
        'word:響く',
        'word:洗濯機',
        'word:控える',
        'grammar:g-te-shimau', // carried over from day2-parcel
        'grammar:g-you-ni-suru',
      ]),
    )
  })

  it('slip path (no date flag, no sato): explaining first is the etiquette slip, then apologise and promise', () => {
    const r = new QuestRunner(quest, fresh(0))
    r.advance() // chime
    r.advance() // door
    r.advance() // hello
    r.advance() // complaint
    expect(nodeOf(r)).toBe('realize_plain')
    r.advance()
    expect(nodeOf(r)).toBe('reply')
    const reply = quest.nodes.reply
    if (reply?.type !== 'choice') throw new Error('reply is not a choice')
    const slips = reply.options.map((o, i) => (o.etiquette ? i : -1)).filter((i) => i >= 0)
    expect(slips.length).toBeGreaterThanOrEqual(1)
    const explainFirst = reply.options.findIndex((o) => o.text.raw.startsWith('実は'))
    expect(slips).toContain(explainFirst)
    // the right options open with an apology
    for (const [i, o] of reply.options.entries()) if (!slips.includes(i)) expect(o.text.raw).toMatch(/^(申し訳ありません|すみません)/)
    r.choose(explainFirst)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('reply')
    r.choose(1)
    expect(nodeOf(r)).toBe('sorry_ok')
    r.advance()
    expect(r.submit('よるはせんたくしないようにします')).toEqual({ correct: true }) // kana works
    r.advance() // after_promise
    r.advance() // resolve
    expect(r.view().kind).toBe('end')
  })

  it('promise: every answer, in kanji and in kana, goes to next', () => {
    const n = inputOf('promise')
    expect(n.accept.length).toBeGreaterThanOrEqual(500)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('promise')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('after_promise')
      }
    }
  })

  it.each([
    '気をつけます',
    'はい、気をつけます',
    '申し訳ありません。今後気をつけます',
    'すみません、以後気をつけます',
    '夜は洗濯機を回さないようにします',
    'これからは夜遅くに洗濯しないようにします',
    'わかりました。夜は使わないようにします',
    '今後はこのようなことがないようにします',
    'はい、控えます',
    '夜中は洗濯しないようにします',
    'すみません、これからは気をつけます',
    'はい、すみません。夜中に洗濯機を回さないようにします',
    '本当に申し訳ありませんでした。今後注意します',
    'はい、そうします',
    'これからは昼間に洗濯するようにします',
  ])('promise accepts %s', (answer) => {
    expect(start('promise').submit(answer)).toEqual({ correct: true })
  })

  it.each(['はい', 'わかりました', 'すみません', '申し訳ありません', '大丈夫です', '洗濯します'])('promise rejects %s', (answer) => {
    expect(start('promise').submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day3-noise')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day3.yaml is Wednesday and opens with the noise complaint at home in the morning', () => {
    const day = parseDayYaml(readFileSync('content/days/day3.yaml', 'utf8'))
    expect(day).toMatchObject({ day: 3, title: '三日目', weekday: '水曜日' })
    expect(day.slots[0]).toEqual({ quest: 'day3-noise', location: 'home', time: '朝' })
  })
})
