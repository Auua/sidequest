// Scripted playthrough of the real day206-rehearsal quest (content/quests/day206/rehearsal.yaml) with QuestRunner.
// Day 206, 昼 at the office (Wed 23 June; all profiles): the rehearsal with 井上さん and the part-timer by video call.
// A real customer arrives mid-explanation (asking 井上さん to finish first is the slip); while waiting, 高橋さん and
// 鈴木さん cancel at once and Saturday's 十一時 shows 「待ち　－１人」; typed: the green 保存 button. Targets g-saichuu,
// g-aida-ni and g-dakedo on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day206/rehearsal.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-saichuu': ['n_customer', 'inoue_sorry', 'takahashi_tomorrow'],
  'g-aida-ni': ['n_wait', 'fujii_idea', 'fujii_check'],
  'g-dakedo': ['n_after', 'close'],
}
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 206,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, wait: 0 | 1 | 'slip', minus: 0 | 1, typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'inoue_hello', 'part_hello', 'sheet', 'inoue_explain', 'n_customer', 'inoue_sorry'])
  expect(nodeOf(r)).toBe('c_wait')
  if (wait === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_wait'])
    expect(nodeOf(r)).toBe('c_wait_again')
    r.choose(1)
  } else r.choose(wait)
  walk(r, ['n_wait', 'fujii_idea', 'n_chat', 'fujii_check', 'fujii_minus', 'screen'])
  expect(nodeOf(r)).toBe('c_minus')
  r.choose(minus)
  walk(r, ['fujii_note', 'inoue_back', 'n_part'])
  expect(nodeOf(r)).toBe('part_ask')
  for (const wrong of ['取り消しです', 'オレンジのボタンです', '赤いボタンです', '手帳から入力です', 'はい']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['part_saved', 'inoue_close', 'n_after', 'takahashi_hear', 'n_retry', 'takahashi_tomorrow', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day206-rehearsal playthrough', () => {
  it.each([
    [0, 0, '右下の緑のボタンです'],
    [1, 1, '保存です'],
    ['slip', 0, '保存ボタンを押してください'],
    ['slip', 1, '緑のボタン'],
  ] as const)('wait %s, minus %s, typed %s: every target is taught, no flags', (wait, minus, typed) => {
    for (const q of quests) {
      const r = play(q, wait, minus, typed)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of Object.keys(TARGETS)) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('each target sits on its all-profile nodes, and the quest has no variants', () => {
    for (const [g, ids] of Object.entries(TARGETS))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${g} on ${id}`).toContain(`grammar:${g}`)
    expect(SRC.split('\n').some((l) => l.includes('variants:'))).toBe(false)
  })

  it('the slip gets a note, then only the two good options', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_wait').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const rest = choiceOf(q, 'c_wait_again').options
    expect(rest).toHaveLength(2)
    for (const o of rest) expect(o.etiquette).toBeUndefined()
  })

  it('canon: the minus at 一時五十二分 in Saturday 十一時, the green 保存, the 予備日', () => {
    const all = Object.values(quests[0]!.nodes).map((n) => ('text' in n ? (n.text?.raw ?? '') : '')).join('')
    for (const s of ['一時五十二分', '待ち　－１人', '土曜日十一時', '予備日', '本番']) expect(all).toContain(s)
    expect(all).not.toContain('ハルト')
  })

  it('is for all profiles, meets the authoring minimums, and has its day slot', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day206.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day206-rehearsal', location: 'office', time: '昼' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
