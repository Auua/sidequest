// Scripted playthrough of the real day169-umbrella quest (content/quests/day169/umbrella.yaml) with QuestRunner. Day
// 169, 朝 at the town station (Mon 17 May; all profiles): a sudden shower, no umbrella; the 売店 is sold out; the
// station's 貸し傘 (保証金 五百円) at the 改札's 窓口 (typed request). Taking a ビニール傘 from the stand is the slip.
// Targets g-tame-genin, g-ippou-da and g-kanousei on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day169/umbrella.yaml', 'utf8')
const TARGETS = ['g-tame-genin', 'g-ippou-da', 'g-kanousei']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 169,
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

/** where: 0 = the 売店 first, 1 = straight to the 窓口, 'slip' = the ビニール傘 from the stand, then a = 0 | 1. */
const play = (q: CompiledQuest, where: 0 | 1 | 'slip', a: 0 | 1, ask: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'rain', 'announce', 'think'])
  expect(nodeOf(r)).toBe('c_what')
  const pick: 0 | 1 = where === 'slip' ? a : where
  if (where === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_what_again')
  }
  r.choose(pick)
  if (pick === 0) walk(r, ['kiosk'])
  walk(r, ['poster', 'ekiin_hi'])
  expect(nodeOf(r)).toBe('ask_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('傘を買いたいんですが')).toEqual({ correct: false })
  expect(r.submit(ask)).toEqual({ correct: true })
  walk(r, ['ekiin_ok'])
  r.choose(a)
  walk(r, ['ekiin_why', 'ekiin_why2'])
  r.choose(a)
  walk(r, ['ekiin_return', 'announce2', 'queue', 'train', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day169-umbrella playthrough', () => {
  it.each([
    [0, 0, '傘を借りたいんですが'],
    [1, 1, '傘を貸していただけますか'],
    ['slip', 0, '傘がないので、傘を貸してください'],
    ['slip', 1, '貸し傘をお願いします'],
  ] as const)('route %s, choices %s, typed %s: all targets taught, no flags', (where, a, ask) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, where, a, ask)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-tame-genin': ['announce', 'announce2'],
      'g-ippou-da': ['ekiin_why', 'queue'],
      'g-kanousei': ['think', 'ekiin_return'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: taking an umbrella from the stand gets a note, then only the kiosk and the window', () => {
    const opts = choiceOf(fm, 'c_what').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_what_again').options
    expect(again.map((o) => o.next)).toEqual(['kiosk', 'poster'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
