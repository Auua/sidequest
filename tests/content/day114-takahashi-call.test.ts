// Scripted playthrough of the real day114-takahashi-call quest (content/quests/day114/takahashi-call.yaml).
// Day 114, 昼 at the office (Tue 23 Mar; all profiles): a video call with 高橋さん in 大阪 (nobody meets him in person
// before 1 Apr). …ている（経歴・記録） taught on every path; お～になる and 受身尊敬 review. Leaving the call first is the
// slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day114/takahashi-call.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 114,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day114-takahashi-call playthrough', () => {
  it.each([
    [0, 'はじめまして。よろしくお願いいたします', '二月二十六日です', 'taka_come'],
    [1, 'こちらこそ、よろしくお願いします', '先月の二十六日です', 'taka_doc'],
  ] as const)('pick %i, typed %s / %s; all three grammar points taught, no flags', (pick, hello, date, answer) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['morning', 'buchou_call'])
      r.choose(pick)
      walk(r, ['buchou_record', 'suzuki_nervous', 'buchou_contest', 'buchou_move', 'two_pm', 'taka_hello'])
      expect(nodeOf(r)).toBe('intro_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(hello)).toEqual({ correct: true })
      walk(r, ['taka_record', 'suzuki_ask', 'taka_home'])
      r.choose(pick)
      walk(r, [answer, 'taka_q'])
      expect(nodeOf(r)).toBe('nouhin_q')
      expect(r.submit('三月二十六日です')).toEqual({ correct: false })
      expect(r.submit(date)).toEqual({ correct: true })
      walk(r, ['taka_honma', 'buchou_hanami', 'taka_hanami', 'taka_bye'])
      r.choose(pick)
      walk(r, ['after_call', 'buchou_after', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      for (const g of ['g-te-iru-keireki', 'g-o-ni-naru', 'g-ukemi-sonkei']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: clicking Leave first gets a note, then only the two farewells', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'leave').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('退出ボタン')
      const r = start(q, 'leave')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['leave_slip'])
      expect(nodeOf(r)).toBe('leave_again')
      expect(choiceOf(q, 'leave_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'leave_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('after_call')
      }
    }
  })

  it('targets and canon in the text; a video call only, buds not blossoms', () => {
    expect(lineOf(other, 'buchou_record').text.raw).toContain('サーバーの管理を八年している')
    expect(lineOf(other, 'buchou_record').text.raw).toContain('移行も二回している')
    expect(lineOf(other, 'buchou_contest').text.raw).toContain('二回優勝している')
    expect(lineOf(other, 'taka_record').text.raw).toContain('移行を二回しています')
    expect(lineOf(other, 'buchou_move').text.raw).toContain('引っ越されるそうだ')
    expect(lineOf(other, 'suzuki_ask').text.raw).toContain('お決めになった')
    expect(choiceOf(other, 'ask').options.map((o) => o.text.raw).join()).toMatch(/お越しになります.*お読みになりました/)
    expect(lineOf(other, 'two_pm').text.raw).toContain('画面')
    expect(lineOf(other, 'taka_bye').text.raw).toContain('四月一日に、そちらでお会いしましょう')
    expect(lineOf(other, 'close').text.raw).toContain('まだつぼみ')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day114.yaml: office 昼, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day114.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day114-takahashi-call', location: 'office', time: '昼' })
  })
})
