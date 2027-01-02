// Scripted playthrough of the real day26-bug quest (content/quests/day26/bug.yaml) with QuestRunner.
// Day 26, 昼 at the office (Fri 25 Dec): orders after 9 p.m. show the next day's date. The typed V辞書形のに answer
// (時間を変換するのに使います; a noun answer → tool_plain), the typed Vていた answer (先月も、もうずれていました; a present or
// plain answer → since_plain), the slip (fixing it quietly), and 部長's call: fix it in the new year.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day26/bug.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 26,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const textOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line' && n?.type !== 'choice' && n?.type !== 'input') throw new Error(`${id} has no text`)
  return n.text?.raw ?? ''
}
const start = (id: string, q: CompiledQuest = quest) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const OPENING = ['back', 'suzuki_mail', 'mail']
const AFTER_DB = ['db', 'data_ok', 'tanaka', 'tool_open']
const ENDING = ['report', 'buchou', 'buchou_more', 'close', 'end_line']

describe('day26-bug playthrough', () => {
  it('main path: のに and ていた targets, report to 部長, fix in the new year', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, OPENING)
    expect(nodeOf(r)).toBe('worry')
    r.choose(0)
    walk(r, AFTER_DB)
    expect(r.submit('時間を変換するのに使います')).toEqual({ correct: true })
    walk(r, ['tool_ok', 'old'])
    expect(r.submit('先月も、もうずれていました')).toEqual({ correct: true })
    walk(r, ['since_ok', 'suzuki_confess'])
    r.choose(0)
    walk(r, ['fix_time'])
    r.choose(0)
    walk(r, ENDING)
    expect(r.view().kind).toBe('end')

    const taught = r.state.taughtToday
    for (const w of ['問い合わせ', '日付', '障害', '画面', 'ずれる', '表示', '時差', '足す', '設定', '変換', '便利', '先月', '気づく', '一行', '報告', 'バグ', '急ぐ', '年明け', '返事', 'お知らせ', '手順書', '増える']) {
      expect(taught.some((t) => t.includes(w)), w).toBe(true)
    }
    for (const g of ['g-te-ita', 'g-no-ni-youto']) expect(taught.some((t) => t.includes(g)), g).toBe(true)
  })

  it('side paths: noun answer, present-tense answer, the slip (other profile)', () => {
    const r = new QuestRunner(other, fresh())
    walk(r, OPENING)
    r.choose(1)
    walk(r, AFTER_DB)
    expect(r.submit('時間の変換に使います')).toEqual({ correct: true })
    walk(r, ['tool_plain', 'old'])
    expect(r.submit('先月もずれています')).toEqual({ correct: true })
    walk(r, ['since_plain', 'since_ok', 'suzuki_confess'])
    r.choose(1)
    walk(r, ['fix_time'])
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('decide_again')
    r.choose(1)
    walk(r, ENDING)
    expect(r.view().kind).toBe('end')
  })

  it('the slip: one etiquette option, then only the two good ones', () => {
    const decide = quest.nodes.decide
    if (decide?.type !== 'choice') throw new Error('decide')
    expect(decide.options.filter((o) => o.etiquette)).toHaveLength(1)
    expect(decide.options[2]?.text.raw).toContain('こっそり')
    const again = quest.nodes.decide_again
    if (again?.type !== 'choice') throw new Error('decide_again')
    expect(again.options.map((o) => o.text.raw)).toEqual(decide.options.slice(0, 2).map((o) => o.text.raw))
    expect(again.options.every((o) => !o.etiquette && o.next === 'report')).toBe(true)
  })

  it('shows what the answers need and keeps canon', () => {
    expect(textOf(quest, 'mail')).toContain('九時半')
    expect(textOf(quest, 'db')).toContain('21:30')
    expect(textOf(quest, 'old')).toContain('11/20 22:40　11/21')
    expect(textOf(quest, 'tool_open')).toContain('時間変換ツール')
    expect(textOf(quest, 'buchou')).toContain('年明けに直そう')
    expect(textOf(quest, 'worry')).toContain('障害')
  })

  it.each([
    ['tool_q', '時差を確かめるのに使います', 'tool_ok'],
    ['tool_q', 'このツールは時間を計算するのに便利です', 'tool_ok'],
    ['tool_q', 'じかんをへんかんするのにつかう', 'tool_ok'],
    ['tool_q', '時差を確かめるために使います', 'tool_plain'],
    ['tool_q', '時間を変換するツールです', 'tool_plain'],
    ['since_q', '先月からずれてた', 'since_ok'],
    ['since_q', '十一月もずれていました', 'since_ok'],
    ['since_q', 'もう起きていました', 'since_ok'],
    ['since_q', '先月も同じです', 'since_plain'],
    ['since_q', '同じでした', 'since_plain'],
  ])('%s: %s goes to %s', (id, answer, next) => {
    const r = start(id)
    expect(r.submit(answer)).toEqual({ correct: true })
    expect(nodeOf(r)).toBe(next)
  })

  it('every accepted answer, in kanji and in kana, goes on (two profiles)', () => {
    for (const q of [quest, other]) {
      for (const id of ['tool_q', 'since_q']) {
        const n = inputOf(q, id)
        const groups: [typeof n.accept, string][] = [[n.accept, n.next], ...(n.branches ?? []).map((b) => [b.accept, b.next] as [typeof n.accept, string])]
        for (const [answers, next] of groups) {
          for (const a of answers) {
            for (const typed of [a.raw, a.readingNorm]) {
              const r = start(id, q)
              expect(r.submit(typed), typed).toEqual({ correct: true })
              expect(nodeOf(r), typed).toBe(next)
            }
          }
        }
      }
    }
  })

  it.each([
    ['tool_q', 'はい'],
    ['tool_q', 'ツールです'],
    ['tool_q', '便利です'],
    ['since_q', '先月'],
    ['since_q', 'はい'],
    ['since_q', '今月からずれていました'],
    ['since_q', '昨日からずれていました'],
  ])('%s rejects %s', (id, answer) => {
    expect(start(id).submit(answer)).toEqual({ correct: false })
  })

  it('is for every profile, meets the authoring minimums and has its office 昼 slot before the review', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day26-bug')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.speaker ?? '').not.toBe('partner')
    const day = parseDayYaml(readFileSync('content/days/day26.yaml', 'utf8'))
    const ids = day.slots.map((s) => ('quest' in s ? s.quest : 'review'))
    expect(ids.indexOf('day26-bug')).toBeGreaterThanOrEqual(0)
    expect(ids.indexOf('day26-bug')).toBeLessThan(ids.indexOf('review'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day26-bug')).toMatchObject({ location: 'office', time: '昼' })
  }, 120000)
})
