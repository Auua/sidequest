// Scripted playthrough of the real day165-fujii-presentation quest (content/quests/day165/fujii-presentation.yaml)
// with QuestRunner. Day 165, 昼 at the office (Thu 13 May; all profiles): the 新人研修 発表会; 藤井さん's slides
// (document lines), she freezes, calling the answer out from the audience is the slip; a question from 営業部, 部長's
// comment, 高橋さん's reassurance. Targets g-to-shite, g-kekka, g-you-na-ki-ga-suru on all-profile nodes; no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day165/fujii-presentation.yaml', 'utf8')
const TARGETS = ['g-to-shite', 'g-kekka', 'g-you-na-ki-ga-suru']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 165,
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}

const play = (q: CompiledQuest, a: 0 | 1, help: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'room', 'fujii_before'])
  expect(nodeOf(r)).toBe('c_cheer')
  r.choose(a)
  walk(r, ['shikai', 'fujii_open', 'slide1', 'slide2', 'fujii_bugs', 'freeze'])
  expect(nodeOf(r)).toBe('c_help')
  if (help === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['help_slip'])
    expect(nodeOf(r)).toBe('c_help_again')
    r.choose(a)
  } else r.choose(help)
  walk(r, ['slide3', 'fujii_meishi', 'question', 'fujii_answer', 'buchou', 'applause', 'after', 'fujii_fast'])
  expect(nodeOf(r)).toBe('c_after')
  r.choose(a)
  walk(r, ['takahashi', 'fujii_relief', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day165-fujii-presentation playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, help %s: all three targets taught, no flags', (a, help) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, a, help)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-shite': ['fujii_open', 'slide1', 'fujii_answer', 'buchou'],
      'g-kekka': ['slide2', 'fujii_bugs', 'fujii_meishi', 'buchou'],
      'g-you-na-ki-ga-suru': ['fujii_fast', 'takahashi', 'fujii_relief'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('the slides are document lines', () => {
    for (const id of ['slide1', 'slide2', 'slide3']) expect(lineOf(fm, id).style).toBe('document')
  })

  it('slip: calling out from the audience gets a note, then only the two quiet helps', () => {
    const opts = choiceOf(fm, 'c_help').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_help_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
