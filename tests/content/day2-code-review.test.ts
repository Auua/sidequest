// Scripted playthrough of the real day2-code-review quest (content/quests/day2/code-review.yaml) with QuestRunner.
// Carry-over from Day 1: レビュー, 修正 and 承認 (taught in day1-office) are taught again here, and the
// opening branches on the `tanaka` relationship that day1-office builds up.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day2/code-review.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (tanaka = 0): StoryState => ({
  day: 2,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: tanaka ? { tanaka } : {},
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
const start = (id: string, tanaka = 0) => new QuestRunner({ ...quest, start: id }, fresh(tanaka))

describe('day2-code-review playthrough', () => {
  it('warm path (tanaka 3 from day 1): reads the comments, softened reply, re-review, asks for tips', () => {
    const r = new QuestRunner(quest, fresh(3))
    const step = (expected: string, act: () => void) => {
      expect(nodeOf(r)).toBe(expected)
      act()
    }
    step('arrive', () => r.advance())
    step('tanaka_warm', () => {
      expect(r.view()).toMatchObject({ kind: 'line', speaker: 'tanaka' })
      r.advance()
    })
    step('comments', () => {
      expect(r.view()).toMatchObject({ kind: 'line', style: 'document' })
      r.advance()
    })
    step('which_must', () => {
      expect(r.submit('③です')).toEqual({ correct: false })
      expect(r.submit('有効期限のチェックです')).toEqual({ correct: true })
    })
    step('must_ok', () => r.advance())
    step('reply_imo', () => r.choose(0))
    step('reply_ok', () => r.advance())
    step('fixing', () => r.advance())
    step('tanaka_check', () => expect(r.submit('はい、修正しました')).toEqual({ correct: true }))
    step('ask_rereview', () => r.choose(0))
    step('approve', () => r.advance())
    step('offer', () => r.choose(0))
    step('tanaka_tips', () => r.advance())
    step('merge', () => r.advance())
    expect(r.view().kind).toBe('end')

    expect(r.state.flags).toMatchObject({ asked_tanaka_review_tips: true })
    expect(r.state.relationships.tanaka).toBe(6)
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(5)
    expect(taught).toEqual(
      expect.arrayContaining([
        'word:レビュー', // carried over from day1-office
        'word:修正', // carried over from day1-office
        'word:承認', // carried over from day1-office
        'word:バグ',
        'word:有効期限',
        'word:お手数',
        'word:恐れ入る',
        'grammar:g-nakute-mo-ii',
      ]),
    )
  })

  it('mistake path (no day-1 relationship): blunt replies, pushing for approval, casual request, then skips the tips', () => {
    const r = new QuestRunner(quest, fresh(0))
    const back = (node: string) => {
      expect(r.view()).toMatchObject({ kind: 'feedback' })
      r.advance()
      expect(nodeOf(r)).toBe(node)
    }
    r.advance() // arrive
    expect(nodeOf(r)).toBe('tanaka_plain')
    r.advance()
    r.advance() // comments
    expect(r.submit('ひとつめです')).toEqual({ correct: true }) // kana works
    r.advance() // must_ok
    r.choose(1) // "I'll leave it as is": etiquette
    back('reply_imo')
    r.choose(2) // "it's only IMO, so I won't": etiquette
    back('reply_imo')
    r.choose(0)
    r.advance() // reply_ok
    r.advance() // fixing
    expect(r.submit('直しました')).toEqual({ correct: true })
    r.choose(2) // すぐ承認してください: etiquette
    back('ask_rereview')
    r.choose(1)
    r.advance() // approve
    r.choose(1) // 教えてよ: etiquette
    back('offer')
    r.choose(2) // not today
    expect(nodeOf(r)).toBe('merge')
    r.advance()
    expect(r.view().kind).toBe('end')
    expect(r.state.flags.asked_tanaka_review_tips).toBeUndefined()
    // tanaka: −1 −1 +1 (reply) −1 +1 (re-review) −1 (casual)
    expect(r.state.relationships.tanaka).toBe(-2)
  })

  for (const id of ['which_must', 'tanaka_check']) {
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
    ['which_must', '①です'],
    ['which_must', '一つ目のコメントです'],
    ['which_must', 'トークンの有効期限です'],
    ['which_must', 'MUSTのやつです'],
    ['which_must', '1番です'],
    ['which_must', '一番目です'],
    ['which_must', '有効期限のチェックですね'],
    ['tanaka_check', '直せました'],
    ['tanaka_check', 'はい、テストも追加しました'],
    ['tanaka_check', 'はい、ちょうど終わったところです'],
    ['tanaka_check', '対応済みです'],
    ['tanaka_check', 'はい、直しました。テストも書きました'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['which_must', '②です'],
    ['which_must', '変数名です'],
    ['tanaka_check', 'まだです'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('the reply and the requests use cushion words; the comments use review prefixes and 〜はいかがでしょうか', () => {
    const reply = quest.nodes.reply_imo
    const ask = quest.nodes.ask_rereview
    const offer = quest.nodes.offer
    const doc = quest.nodes.comments
    if (reply?.type !== 'choice' || ask?.type !== 'choice' || offer?.type !== 'choice' || doc?.type !== 'line') throw new Error('unexpected node types')
    expect(reply.options[0]?.text.raw).toContain('ご指摘ありがとうございます')
    expect(reply.options[0]?.text.raw).toContain('恐れ入りますが')
    for (const i of [0, 1]) expect(ask.options[i]?.text.raw).toContain('お手数ですが')
    expect(offer.options[0]?.text.raw).toContain('もしよろしければ')
    for (const s of ['［MUST］', '［IMO］', '［nits］', 'いかがでしょうか', 'お手数ですが']) expect(doc.text.raw).toContain(s)
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day2-code-review')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    expect(nodes.some((n) => n.type === 'choice' && n.options.some((o) => o.etiquette))).toBe(true)
    for (const n of nodes) if (n.type === 'choice' && n.teachIds.length > 0) expect(n.text).toBeDefined()
  }, 120000)

  it('day2.yaml plays the code review at the office at noon, after the parcel', () => {
    const day = parseDayYaml(readFileSync('content/days/day2.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day2-parcel' })
    expect(day.slots[1]).toEqual({ quest: 'day2-code-review', location: 'office', time: '昼' })
  })
})
