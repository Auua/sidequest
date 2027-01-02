// Scripted playthrough of the real day179-notebook-screen quest (content/quests/day179/notebook-screen.yaml) with
// QuestRunner. Day 179, 昼 at the office (Thu 27 May; all profiles): a video call with 井上さん and 松田さん about the
// reception notebook; sketch A (one line per customer) beats B (big boxes), with B's letter size; entry from 予約一覧;
// nothing shown when nobody waits. Asking for a photo of the page by mail is the slip. Targets g-hou-ga and
// g-douyatte-dono on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day179/notebook-screen.yaml', 'utf8')
const TARGETS = ['g-hou-ga', 'g-douyatte-dono']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 179,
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

const play = (q: CompiledQuest, a: 0 | 1, page: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'matsuda_hi', 'inoue_page', 'page'])
  expect(nodeOf(r)).toBe('c_page')
  if (page === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_page_again')
    r.choose(a)
  } else r.choose(page)
  walk(r, ['fujii_how', 'inoue_how', 'sketch'])
  r.choose(a)
  walk(r, ['inoue_a', 'matsuda_b', 'inoue_big'])
  r.choose(a)
  walk(r, ['inoue_where', 'fujii_zero', 'inoue_zero', 'inoue_practice', 'matsuda_close', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day179-notebook-screen playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, notebook %s: all targets taught, no flags', (a, page) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, page)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-hou-ga': ['inoue_a', 'fujii_zero', 'inoue_zero'],
      'g-douyatte-dono': ['fujii_how', 'inoue_where', 'inoue_practice'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it("slip: asking for a photo of the customers' page gets a note, then only the two apologies", () => {
    const opts = choiceOf(fm, 'c_page').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_page_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
