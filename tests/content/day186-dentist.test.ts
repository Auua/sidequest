// Scripted playthrough of the real day186-dentist quest (content/quests/day186/dentist.yaml).
// Day 186, 夕方 at 駅前の歯医者 (Thu 3 June; all profiles): a chipped filling repaired in the last slot (六時半); she is
// ten minutes late; not phoning is the slip; typed: when it chipped (昨日). The September check-up stays. Target
// g-te-sumimasen on all-profile lines with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day186/dentist.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 186,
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

const play = (q: CompiledQuest, call: 0 | 1 | 'slip', typed: string, ask: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'late'])
  expect(nodeOf(r)).toBe('c_call')
  if (call === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_think'])
    expect(nodeOf(r)).toBe('c_call_again')
    r.choose(ask)
  } else r.choose(call)
  walk(r, ['call', 'reception_phone', 'arrive', 'reception', 'poster', 'floss', 'called', 'reply'])
  expect(nodeOf(r)).toBe('when_q')
  expect(r.submit('今日です')).toEqual({ correct: false })
  expect(r.submit('先週')).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['haisha_look'])
  r.choose(ask)
  walk(r, ['haisha_hard', 'repair', 'haisha_done', 'reception_out', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day186-dentist playthrough', () => {
  it.each([
    [0, '昨日です', 0],
    [1, 'きのう', 1],
    ['slip', '昨日の三時ごろです', 0],
    ['slip', '水曜日です', 1],
  ] as const)('call %s, typed %s, ask %s: the target taught, no flags', (call, typed, ask) => {
    for (const q of [fm, ff, mm]) {
      const r = play(q, call, typed, ask)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-te-sumimasen')
    }
  })

  it('the target sits on lines every profile sees; the quest has no variants', () => {
    for (const id of ['arrive', 'called', 'reply'])
      for (const q of [fm, ff, mm]) expect(teachIds(q, id), id).toContain('grammar:g-te-sumimasen')
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it('slip: not phoning gets a note, then only the two ways of phoning', () => {
    const opts = choiceOf(fm, 'c_call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_call_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('a repair visit: the September check-up stays', () => {
    expect(SRC).toContain('九月の定期検診は、そのままで大丈夫です。今日は、直すだけですから。')
    expect(fm.nodes.haisha_hard?.type).toBe('line')
  })
})
