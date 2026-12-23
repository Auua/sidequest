// Scripted playthrough of the real day42-short-replies quest (content/quests/day42/short-replies.yaml) with QuestRunner.
// Day 42, 夜 at home (Sun 10 Jan), LINE with ハルト (f-m only): his replies are one or two words (ruling 6: tired and busy,
// not angry). Her news (typed: the cut finger, or the お汁粉 → h_oshiruko), her worry (かな; のに), then short_replies =
// asked | waited; three messages in a row is the slip. Nothing is resolved.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day42/short-replies.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 42,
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
const textOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day42-short-replies playthrough', () => {
  it('asked path: the finger, the worry, she asks; short_replies = asked', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    r.choose(0)
    walk(r, ['read', 'h_yesterday'])
    expect(r.submit('今日、料理中に指を切っちゃった')).toEqual({ correct: true })
    walk(r, ['h_finger'])
    r.choose(0)
    walk(r, ['h_finger2', 'worry', 'worry2'])
    r.choose(0)
    expect(r.state.flags.short_replies).toBe('asked')
    walk(r, ['h_asked', 'asked_after', 'bed'])
    expect(r.view().kind).toBe('end')
    expect(r.state.relationships).toEqual({})
    const taught = r.state.taughtToday
    for (const w of ['落ち着く', 'お礼', '既読', '返事', '心配', 'いつも', 'スタンプ', '怒る', '悪い', 'それとも', '忙しい', '疲れる', '別に', '本当', '以上', '電気', '消す', '戻る']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-kana', 'g-noni']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('waited path: the お汁粉, the slip, then she leaves it; short_replies = waited', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['home'])
    r.choose(1)
    walk(r, ['read', 'h_yesterday'])
    expect(r.submit('佐藤さんとお汁粉を食べた')).toEqual({ correct: true })
    walk(r, ['h_oshiruko', 'worry', 'worry2'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    expect(r.state.flags.short_replies).toBeUndefined()
    r.advance()
    expect(nodeOf(r)).toBe('choose_again')
    r.choose(1)
    expect(r.state.flags.short_replies).toBe('waited')
    walk(r, ['h_waited', 'waited_after', 'bed'])
    expect(r.view().kind).toBe('end')
    expect(r.state.taughtToday.some((t) => t.includes('犬'))).toBe(true)
  })

  it('the slip: one etiquette option, then only the two good ones, each setting the flag', () => {
    const c = quest.nodes.choose
    if (c?.type !== 'choice') throw new Error('choose')
    expect(c.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(c.options[2]?.effects).toBeUndefined()
    const again = quest.nodes.choose_again
    if (again?.type !== 'choice') throw new Error('choose_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(c.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.map((o) => o.effects?.flags?.short_replies)).toEqual(['asked', 'waited'])
  })

  it('ruling 6: his replies are one or two words, never angry; the worry uses かな; nothing is resolved', () => {
    const his = Object.entries(quest.nodes).filter(([, n]) => (n.type === 'line' || n.type === 'choice' || n.type === 'input') && n.speaker === 'partner')
    expect(his.length).toBeGreaterThanOrEqual(5)
    for (const [id] of his) expect(textOf(id).length, id).toBeLessThanOrEqual(12)
    for (const [id] of his) expect(textOf(id), id).not.toMatch(/怒|ムカ|うるさい|知らない/)
    expect(textOf('worry')).toContain('怒ってるのかな')
    expect(textOf('worry2')).toContain('忙しいのかな')
    expect(textOf('bed')).toMatch(/かな。$/)
    const all = Object.keys(quest.nodes).map((id) => (['end', 'branch'].includes(quest.nodes[id]?.type ?? '') ? '' : textOf(id))).join('')
    expect(all).not.toMatch(/ごめん|仲直り|残業|休日出勤/)
  })

  it.each([
    ['指を切っちゃった', 'h_finger'],
    ['気をつけていたのに、指を切っちゃった', 'h_finger'],
    ['指切っちゃった', 'h_finger'],
    ['お昼に佐藤さんとお汁粉を食べた', 'h_oshiruko'],
    ['お汁粉食べた', 'h_oshiruko'],
  ])('today_q: %s goes to %s', (answer, next) => {
    const r = start('today_q')
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on', () => {
    const n = quest.nodes.today_q
    if (n?.type !== 'input') throw new Error('today_q')
    const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
    for (const [answers, next] of groups) {
      for (const a of answers) {
        for (const typed of [a.raw, a.readingNorm]) {
          const r = start('today_q')
          expect(r.submit(typed), typed).toEqual({ correct: true })
          expect(nodeOf(r), typed).toBe(next)
        }
      }
    }
  })

  it.each([['うん'], ['おやすみ'], ['怒ってる？'], ['お汁粉'], ['足を切っちゃった']])('today_q rejects %s', (answer) => {
    expect(start('today_q').submit(answer)).toEqual({ correct: false })
  })

  it('is f-m only, a phone scene, meets the minimums and has its home 夜 slot last before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day42-short-replies')
    expect(quest.profiles).toEqual(['f-m'])
    expect(quest.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day42.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day42-short-replies')).toBeGreaterThan(ids.indexOf('day42-cut-finger'))
    expect(ids.indexOf('day42-short-replies')).toBe(ids.indexOf('review') - 1)
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day42-short-replies')).toMatchObject({ location: 'home', time: '夜' })
  }, 120000)
})
