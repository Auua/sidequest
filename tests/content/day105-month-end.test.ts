// Scripted playthrough of the real day105-month-end quest (content/quests/day105/month-end.yaml) with QuestRunner.
// Day 105, 夜 at home (Sun 14 Mar; all profiles): the late washing machine is the slip; she writes the month in her
// notebook (document lines; typed 仕事は増える一方だ, a correct sentence without 一方だ branches; typed wedding date).
// 一方だ and のではないだろうか taught on every path; たら and てくる／ていく review. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day105/month-end.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 105,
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

const play = (q: CompiledQuest, ippou: string, rewrite: boolean, date: string, pick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['night'])
  r.choose(pick)
  walk(r, ['tea', 'page1'])
  expect(nodeOf(r)).toBe('ippou_q')
  expect(r.submit('仕事は増える')).toEqual({ correct: false })
  expect(r.submit(ippou)).toEqual({ correct: true })
  walk(r, rewrite ? ['ippou_other', 'page2'] : ['page2'])
  r.choose(pick)
  walk(r, ['page3', 'window', 'page4'])
  expect(nodeOf(r)).toBe('wedding_q')
  expect(r.submit('四月十一日')).toEqual({ correct: false })
  expect(r.submit(date)).toEqual({ correct: true })
  walk(r, ['page5', 'reread'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day105-month-end playthrough', () => {
  it.each([
    ['仕事は増える一方だ', false, '四月十日', 0],
    ['増える一方です', false, '4月10日', 1],
    ['仕事はどんどん増えている', true, 'とおか', 0],
  ])('%s → page2 (rewrite: %s); no flags or relationships; targets and reviews taught', (ippou, isOther, date, pick) => {
    for (const q of [quest, other]) {
      const r = play(q, ippou, isOther, date, pick)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ippou-da', 'g-no-dewa-nai-darou', 'g-tara', 'g-te-kuru-iku-henka']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: the washing machine at ten gets a note, then only timer or hand-wash', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'laundry').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('洗濯機を回そう')
      const r = start(q, 'laundry')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('laundry_again')
      expect(choiceOf(q, 'laundry_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'laundry_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('tea')
      }
    }
  })

  it('canon: 田中先輩 left on Friday, the April role, the wedding on 四月十日; grammar in the notebook', () => {
    expect(lineOf(other, 'page1').text.raw).toContain('金曜日が、田中先輩の最後の日')
    expect(lineOf(other, 'page1').text.raw).toContain('のではないだろうか')
    expect(lineOf(other, 'page2').text.raw).toContain('増える一方だ')
    expect(lineOf(other, 'page2').text.raw).toContain('大川商事の担当')
    expect(lineOf(other, 'page4').text.raw).toContain('暖かくなる一方だ')
    expect(lineOf(other, 'page5').text.raw).toContain('四月十日')
  })

  it('f-m: ハルト in the tea and spring lines; other profiles: no partner', async () => {
    expect(lineOf(quest, 'tea').text.raw).toContain('ハルト')
    expect(lineOf(quest, 'page4').text.raw).toContain('ハルト')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day105-month-end')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day105.yaml: park 昼, 佐藤さん 夕方, the notebook 夜, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day105.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day105-month-end', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
