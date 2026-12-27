// Scripted playthrough of the real day207-last-bug quest (content/quests/day207/last-bug.yaml) with QuestRunner.
// Day 207, 夕方 at the office (Thu 24 June, the 予備日; all profiles): yesterday's 「待ち　－１人」 won't reproduce until
// the log shows both cancellations at 一時五十二分十秒 (typed: the same; minutes alone → look at the seconds). The fix:
// count the waiting customers again each time; green by 七時四十分. Leaving 藤井さん alone is the slip. Targets g-toki,
// g-you-ga-nai and g-temo-hajimaranai on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day207/last-bug.yaml', 'utf8')
const TARGETS: Record<string, string[]> = {
  'g-toki': ['fujii_tired', 'n_same', 't_explain', 'fujii_why', 'close'],
  'g-you-ga-nai': ['fujii_yougana', 'suzuki_worry'],
  'g-temo-hajimaranai': ['takahashi_calm', 'n_think'],
}
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 207,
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

const play = (q: CompiledQuest, diff: 0 | 1, minutesFirst: boolean, typed: string, fix: 0 | 1, leave: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'fujii_tired', 'fujii_yougana', 'suzuki_worry', 'takahashi_calm', 'n_think'])
  r.choose(diff)
  walk(r, ['t_log', 'log'])
  expect(nodeOf(r)).toBe('q_time')
  for (const wrong of ['違います', 'わかりません', '一時半です', '高橋さんです', 'はい']) expect(r.submit(wrong)).toEqual({ correct: false })
  if (minutesFirst) {
    expect(r.submit('一時五十二分です')).toEqual({ correct: true })
    walk(r, ['t_sec'])
    expect(nodeOf(r)).toBe('q_time')
  }
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['n_same', 't_explain', 'fujii_why', 'fujii_test', 'result', 'fujii_red'])
  r.choose(fix)
  if (fix === 0) walk(r, ['t_hide'])
  walk(r, ['t_count', 'fix', 'bucho', 'fujii_stay'])
  expect(nodeOf(r)).toBe('c_leave')
  if (leave === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_leave'])
    expect(nodeOf(r)).toBe('c_leave_again')
    r.choose(1)
  } else r.choose(leave)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day207-last-bug playthrough', () => {
  it.each([
    [0, false, '同じです', 0, 0],
    [1, true, '同時です', 1, 1],
    [0, false, '一時五十二分十秒です', 1, 'slip'],
    [1, true, '二つとも同じ時間です', 0, 'slip'],
  ] as const)('diff %s, minutes first %s, typed %s, fix %s, leave %s: every target is taught, no flags', (diff, mf, typed, fix, leave) => {
    for (const q of quests) {
      const r = play(q, diff, mf, typed, fix, leave)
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

  it('the slip gets a note, then only the two good options; c_fix has no slip', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_leave').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const rest = choiceOf(q, 'c_leave_again').options
    expect(rest).toHaveLength(2)
    for (const o of rest) expect(o.etiquette).toBeUndefined()
    for (const o of choiceOf(q, 'c_fix').options) expect(o.etiquette).toBeUndefined()
  })

  it('canon: the same second, the recount fix, 七時 switch-over and 九時 showroom; not the UTC or text-sort bug', () => {
    const all = Object.values(quests[0]!.nodes).map((n) => ('text' in n ? (n.text?.raw ?? '') : '')).join('')
    for (const s of ['一時五十二分十秒', '数え直', '七時四十分', '七時に', '九時にショールーム', '予備日']) expect(all).toContain(s)
    for (const s of ['世界標準時', '文字として', 'ハルト']) expect(all).not.toContain(s)
  })

  it('is for all profiles, meets the authoring minimums, and has its day slot', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day207.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day207-last-bug', location: 'office', time: '夕方' })
    expect(day.slots[day.slots.length - 1]).toMatchObject({ review: true })
  })
})
