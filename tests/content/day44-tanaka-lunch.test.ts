// Scripted playthrough of the real day44-tanaka-lunch quest (content/quests/day44/tanaka-lunch.yaml) with QuestRunner.
// Day 44 lunch at the ramen shop with 田中先輩 (all profiles): no answer yet from 小林さん (はず, 必ずしも〜わけじゃない),
// her advice (メールしてみたらどう？, 書いておいたらいいよ); naming the client in the shop is the slip; optionally a friend
// who has gone quiet (嫌われたわけじゃない, 待ってみたら？, 元気になるといいね); f-m says 友だち for ハルト.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day44/tanaka-lunch.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 44,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'f-f')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day44-tanaka-lunch playthrough', () => {
  it('asks about the friend: every target on the way', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, ['open', 't_start'])
    expect(nodeOf(r)).toBe('reply_q')
    expect(r.submit('はい')).toEqual({ correct: false })
    expect(r.submit('まだ来ていません')).toEqual({ correct: true })
    r.choose(0)
    walk(r, ['t_hazu', 't_wake', 't_tara'])
    expect(r.submit('そうしてみます')).toEqual({ correct: true })
    walk(r, ['t_tarai', 'ramen', 'eat'])
    r.choose(0)
    walk(r, ['friend_intro'])
    expect(nodeOf(r)).toBe('tell')
    r.choose(0)
    walk(r, ['t_friend1', 't_friend2'])
    r.choose(0)
    walk(r, ['leave', 'close'])
    expect(r.view().kind).toBe('end')
    const taught = r.state.taughtToday
    const words = taught.filter((t) => t.startsWith('word:'))
    expect(words.length).toBeGreaterThanOrEqual(14)
    expect(words.length).toBeLessThanOrEqual(24)
    expect(taught).toEqual(
      expect.arrayContaining(['grammar:g-tara-dou', 'grammar:g-to-ii-tara-ii', 'grammar:g-hazu-desu', 'grammar:g-wake-dewa-nai', 'grammar:g-go-itadaku']),
    )
    expect(r.state.flags).toEqual({})
  })

  it('ruling 6: はず and わけではない are taught without asking about the friend, after the slip', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 't_start'])
    expect(r.submit('まだです')).toEqual({ correct: true })
    expect(choiceOf(quest, 'worry').options.filter((o) => o.etiquette).length).toBe(1)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('worry_again')
    const again = choiceOf(quest, 'worry_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('小林'))).toBe(false)
    r.choose(1)
    walk(r, ['t_hazu', 't_wake', 't_tara'])
    expect(r.submit('夕方にメールしてみます')).toEqual({ correct: true })
    walk(r, ['t_tarai', 'ramen', 'eat'])
    r.choose(1)
    walk(r, ['t_small', 'leave', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday).toEqual(
      expect.arrayContaining(['grammar:g-hazu-desu', 'grammar:g-wake-dewa-nai', 'grammar:g-tara-dou', 'grammar:g-to-ii-tara-ii']),
    )
  })

  it('f-m says 友だち for ハルト; other profiles never see his name', () => {
    expect(choiceOf(quest, 'tell').text?.raw).toContain('ハルト')
    expect(choiceOf(other, 'tell').text?.raw).not.toContain('ハルト')
    for (const n of Object.values(other.nodes)) {
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.text?.raw ?? '').not.toContain('ハルト')
    }
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    for (const [id, next] of [
      ['reply_q', 'worry'],
      ['plan_q', 't_tarai'],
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
    ['reply_q', 'いいえ、まだです'],
    ['reply_q', 'それが、まだなんです'],
    ['plan_q', 'ありがとうございます。そうしてみます'],
    ['plan_q', 'わかりました。そうしてみます'],
  ])('%s accepts %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: true })
  })

  it.each([
    ['reply_q', '来ました'],
    ['plan_q', 'はい'],
    ['plan_q', '電話してみます'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('compiles for every profile, meets the minimums, ramen 昼 slot first on day 44', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day44-tanaka-lunch')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day44.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day44-tanaka-lunch', location: 'ramen', time: '昼' })
  }, 120000)
})
