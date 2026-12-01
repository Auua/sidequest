// Scripted playthrough of the real day3-estimate quest (content/quests/day3/estimate.yaml) with QuestRunner.
// Carry-over from earlier days: チケット (day2-code-review: the follow-up ticket for review comment ②) and
// g-made-ni (day2-parcel) are taught again here. The opening reads the `buchou` relationship built on days 1–2
// (day1-office's 朝会 report, day2-leaving's goodbye).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day3/estimate.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (buchou = 0): StoryState => ({
  day: 3,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: buchou ? { buchou } : {},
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

describe('day3-estimate playthrough', () => {
  it('good path (buchou 2): estimates three days, softens "no" with an alternative, confirms with 承知しました', () => {
    const r = new QuestRunner(quest, fresh(2))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('buchou_warm', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'yamamoto' })
      r.advance()
    })
    step('think', () => r.advance())
    step('ask_days', () => {
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit('三日くらいかかりそうです')).toEqual({ correct: true })
    })
    step('days_reply', () => r.advance())
    step('answer_deadline', () => {
      const v = r.view()
      if (v.kind !== 'choice') throw new Error('expected a choice')
      r.choose(0)
    })
    step('buchou_ok', () => r.advance())
    step('tanaka_backup', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'tanaka' })
      r.advance()
    })
    step('ask_nits', () => expect(r.submit('10分くらいで終わりそうです')).toEqual({ correct: true }))
    step('nits_ok', () => r.advance())
    step('confirm', () => expect(r.submit('承知しました')).toEqual({ correct: true }))
    step('closing', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.relationships.buchou).toBe(3)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:見積もり',
        'word:工数',
        'word:チケット', // carried over from day2-code-review
        'word:厳しい',
        'word:ついでに',
        'word:可能',
        'grammar:g-made-ni', // carried over from day2-parcel
        'grammar:g-kamoshiremasen',
      ]),
    )
  })

  it('mistake path (no relationship): flat 無理です, then over-promising, then the partial alternative and 了解しました', () => {
    const r = new QuestRunner(quest, fresh(0))
    r.advance() // arrive
    expect(nodeOf(r)).toBe('buchou_plain')
    r.advance()
    r.advance() // think
    expect(r.submit('みっかくらいかかりそうです')).toEqual({ correct: true }) // kana works
    r.advance() // days_reply
    r.choose(2) // 無理です: etiquette
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('answer_deadline')
    r.choose(3) // over-promising: 田中先輩 steps in
    expect(nodeOf(r)).toBe('tanaka_worry')
    r.advance()
    expect(nodeOf(r)).toBe('answer_deadline')
    r.choose(1) // partial alternative
    expect(nodeOf(r)).toBe('buchou_partial')
    r.advance()
    r.advance() // tanaka_backup
    expect(r.submit('一時間くらいで終わりそうです')).toEqual({ correct: true })
    r.advance() // nits_ok
    expect(r.submit('了解しました')).toEqual({ correct: true })
    expect(nodeOf(r)).toBe('ryoukai')
    r.advance()
    expect(nodeOf(r)).toBe('closing')
    r.advance()
    expect(r.view().kind).toBe('end')
    // buchou: −1 (無理です) +1 (partial alternative)
    expect(r.state.relationships.buchou ?? 0).toBe(0)
  })

  for (const id of ['ask_days', 'ask_nits', 'confirm']) {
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
    ['ask_days', '3日くらいかかりそうです'],
    ['ask_days', 'そうですね、三日ぐらいかかりそうです'],
    ['ask_days', '2、3日かかりそうです'],
    ['ask_days', '三日ほどかかると思います'],
    ['ask_nits', '30分くらいで終わりそうです'],
    ['ask_nits', '10分くらいで終わりそうです'],
    ['ask_nits', '5分もかからないと思います'],
    ['ask_nits', 'すぐです'],
    ['ask_days', '三日程度かかりそうです'],
    ['ask_days', '3日くらいかかるかもしれません'],
    ['confirm', '承知しました。その予定で進めます'],
    ['ask_nits', 'はい、一時間ぐらいかかりそうです'],
    ['ask_nits', 'すぐ終わりそうです'],
    ['confirm', 'はい、承知いたしました'],
    ['confirm', 'かしこまりました'],
    ['confirm', '金曜日までに対応します'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['ask_days', 'はい'],
    ['ask_days', 'わかりません'],
    ['ask_nits', 'はい'],
    ['ask_nits', '直します'],
    ['confirm', 'はい'],
    ['confirm', '大丈夫です'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('other estimates are accepted as a branch where 田中先輩 suggests three days, then rejoin', () => {
    for (const answer of ['二日くらいかかりそうです', '一週間くらいかかると思います', 'ふつかくらいです']) {
      const r = start('ask_days')
      expect(r.submit(answer), answer).toEqual({ correct: true })
      expect(nodeOf(r), answer).toBe('tanaka_pad')
      r.advance()
      expect(nodeOf(r)).toBe('days_reply')
    }
  })

  it('the three-day schedule ends on Friday evening for a Monday-afternoon release', () => {
    const texts = ['days_reply', 'buchou_ok', 'buchou_partial'].map((id) => {
      const n = quest.nodes[id]
      if (n?.type !== 'line') throw new Error(`${id} is not a line`)
      return n.text.raw
    })
    expect(texts[0]).toContain('月曜日の午後にリリース')
    expect(texts[1]).toContain('金曜日の夕方まで')
    expect(texts[2]).toContain('金曜日の夕方まで')
    for (const t of texts) expect(t).not.toContain('午前中')
  })

  it('the softened options say 〜かもしれません and offer 〜なら可能です; the slip says 無理です', () => {
    const c = quest.nodes.answer_deadline
    if (c?.type !== 'choice') throw new Error('answer_deadline is not a choice')
    expect(c.options[0]?.text.raw).toContain('難しいかもしれません')
    expect(c.options[0]?.text.raw).toContain('金曜日の夕方までなら可能です')
    expect(c.options[1]?.text.raw).toContain('厳しいかもしれません')
    expect(c.options[2]?.text.raw).toContain('無理です')
    expect(c.options[2]?.etiquette).toBeDefined()
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day3-estimate')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day3.yaml plays the estimate at the office at noon, after the noise complaint', () => {
    const day = parseDayYaml(readFileSync('content/days/day3.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day3-noise' })
    expect(day.slots[1]).toEqual({ quest: 'day3-estimate', location: 'office', time: '昼' })
  })
})
