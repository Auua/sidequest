// Scripted playthrough of the real day185-waitcount-design quest (content/quests/day185/waitcount-design.yaml).
// Day 185, 昼 at the office (Wed 2 June; all profiles): the waiting-count design page (「待ち　○人」 next to the time,
// nothing for zero, the button above the list), 藤井さん's three colour samples (navy bold chosen; red kept for the
// notice), the mail to 松田さん before 五時. 「どれでもいいよ」 is the slip. Targets g-ichi and g-dore on all-profile
// nodes with no variants. No typed answers, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day185/waitcount-design.yaml', 'utf8')
const TARGETS = ['g-ichi', 'g-dore']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 185,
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

const play = (q: CompiledQuest, button: 0 | 1, color: 0 | 1 | 2 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'page', 'takahashi_read'])
  expect(nodeOf(r)).toBe('c_button')
  r.choose(button)
  walk(r, ['takahashi_note', 'fujii_samples', 'samples'])
  expect(nodeOf(r)).toBe('c_color')
  if (color === 'slip') {
    r.choose(3)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_color_again')
    r.choose(button)
  } else r.choose(color)
  walk(r, ['takahashi_red', 'fujii_navy', 'page_color', 'fujii_test', 'mail', 'matsuda_reply', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day185-waitcount-design playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 2],
    [1, 'slip'],
  ] as const)('button %s, colour %s: all targets taught, no flags', (button, color) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, button, color)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-ichi': ['page', 'takahashi_read', 'takahashi_note'],
      'g-dore': ['fujii_samples', 'c_color', 'takahashi_red'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: どれでもいいよ gets a note, then only the three real picks', () => {
    const opts = choiceOf(fm, 'c_color').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[3]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_color_again').options
    expect(again).toHaveLength(3)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
