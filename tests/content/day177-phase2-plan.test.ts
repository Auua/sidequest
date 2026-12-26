// Scripted playthrough of the real day177-phase2-plan quest (content/quests/day177/phase2-plan.yaml) with QuestRunner.
// Day 177, 昼 at the office (Tue 25 May; all profiles): planning phase 2 on the whiteboard (design to Wed 2 June, build
// 7–11, test 14–18, fixes 21–22, 井上さん's rehearsal Wed 23, spare day 24, in use Fri 25 June). The go-live-morning
// rehearsal is the slip; the go-live date is typed for 部長. Targets g-yotei and g-te-kara on all-profile lines. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day177/phase2-plan.yaml', 'utf8')
const TARGETS = ['g-yotei', 'g-te-kara']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 177,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mm = await compileFixture(SRC, 'm-m')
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

const play = (q: CompiledQuest, a: 0 | 1, reh: 0 | 1 | 'slip', date: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_start', 'think', 't_order'])
  r.choose(a)
  walk(r, ['t_design', 'f_why', 't_why', 'board1', 't_reh_q'])
  expect(nodeOf(r)).toBe('c_reh')
  if (reh === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['reh_slip'])
    expect(nodeOf(r)).toBe('c_reh_again')
    r.choose(a)
  } else r.choose(reh)
  walk(r, ['t_reh', 'f_tests', 't_tests', 'f_wow', 'board2', 'b_visit'])
  expect(nodeOf(r)).toBe('date_q')
  expect(r.submit('二十三日です')).toEqual({ correct: false })
  expect(r.submit('五月二十八日です')).toEqual({ correct: false })
  expect(r.submit(date)).toEqual({ correct: true })
  walk(r, ['summary', 'b_ok', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day177-phase2-plan playthrough', () => {
  it.each([
    [0, 0, '六月二十五日です'],
    [1, 1, '二十五日の金曜日です'],
    [0, 'slip', '二十五日から使い始める予定です'],
    [1, 'slip', '来月の二十五日です'],
  ] as const)('choice %s, rehearsal %s, typed %s: all targets taught, no flags', (a, reh, date) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, reh, date)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-yotei': ['t_reh', 'board2', 'summary'],
      'g-te-kara': ['t_order', 't_design', 't_why', 'summary'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: the go-live-morning rehearsal gets a note, then only the twenty-third', () => {
    const opts = choiceOf(fm, 'c_reh').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_reh_again').options
    expect(again.map((o) => o.next)).toEqual(['t_reh', 't_reh'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
