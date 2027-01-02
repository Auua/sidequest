// Scripted playthrough of the real day176-umbrella-return quest (content/quests/day176/umbrella-return.yaml) with
// QuestRunner. Day 176, 朝 at the town station (Mon 24 May; all profiles): the yellow 貸し傘 back on the last day; the
// 駅員 asks when she borrowed it (typed); the ¥500 deposit back. Leaving it in the stand is the slip. Targets
// g-nakereba-naranai, g-jisho-jikan and g-itsu on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day176/umbrella-return.yaml', 'utf8')
const TARGETS = ['g-nakereba-naranai', 'g-jisho-jikan', 'g-itsu']
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 176,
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

/** how: 0 | 1 = wait at the window, 'slip' = the stand first; a = the later both-fine choices; when = the typed day. */
const play = (q: CompiledQuest, how: 0 | 1 | 'slip', a: 0 | 1, say: string, when: string, vague = false) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'week', 'early', 'stand'])
  expect(nodeOf(r)).toBe('c_how')
  if (how === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['how_slip'])
    expect(nodeOf(r)).toBe('c_how_again')
    r.choose(a)
  } else r.choose(how)
  walk(r, ['ekiin_hi'])
  expect(nodeOf(r)).toBe('say_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('傘を借りたいんですが')).toEqual({ correct: false })
  expect(r.submit(say)).toEqual({ correct: true })
  walk(r, ['ekiin_when'])
  expect(nodeOf(r)).toBe('when_q')
  expect(r.submit('今日です')).toEqual({ correct: false })
  expect(r.submit(when)).toEqual({ correct: true })
  if (vague) walk(r, ['when_vague', 'when_vague2'])
  walk(r, ['ekiin_check', 'ekiin_record', 'ekiin_refund'])
  r.choose(a)
  walk(r, ['ekiin_half', 'ekiin_rain'])
  r.choose(a)
  walk(r, ['ekiin_bye', 'gate'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day176-umbrella-return playthrough', () => {
  it.each([
    [0, 0, '傘を返しに来ました', '先週の月曜日です', false],
    [1, 1, '貸し傘をお返しします', '十七日です', false],
    ['slip', 0, '先週借りた傘を返しに来ました', '先週です', true],
    ['slip', 1, '返しに来ました', '一週間前です', false],
  ] as const)('route %s, choices %s, typed %s / %s: all targets taught, no flags', (how, a, say, when, vague) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, how, a, say, when, vague)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on lines every profile sees; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-nakereba-naranai': ['open', 'ekiin_record'],
      'g-jisho-jikan': ['week', 'early', 'gate'],
      'g-itsu': ['ekiin_when', 'ekiin_rain'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of [fm, ff, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: leaving it in the stand gets a note, then only handing it in at the window', () => {
    const opts = choiceOf(fm, 'c_how').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_how_again').options
    expect(again.map((o) => o.next)).toEqual(['ekiin_hi', 'ekiin_hi'])
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
