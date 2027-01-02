// Scripted playthrough of the real day191-tourist quest (content/quests/day191/tourist.yaml) with QuestRunner.
// Day 191, 夕方 at the town station (Tue 8 June; all profiles): an Australian couple asks the way to 月見寺 for Saturday's
// 紫陽花まつり. Typed: the earliest train with no change (九時十二分; branch 九時四十二分 → later_train → earlier). Rapid
// casual directions are the slip. Targets g-doko-desuka and g-okuni-wa-dochira on all-profile nodes with no variants.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day191/tourist.yaml', 'utf8')
const TARGETS = ['g-doko-desuka', 'g-okuni-wa-dochira']
let all: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 191,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  all = await Promise.all((['f-m', 'f-f', 'm-f', 'm-m'] as const).map((p) => compileFixture(SRC, p)))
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

const play = (q: CompiledQuest, answer: 0 | 1 | 'slip', typed: string, after: string[], a: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'woman_ask'])
  expect(nodeOf(r)).toBe('c_answer')
  if (answer === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_answer_again')
    r.choose(a)
  } else r.choose(answer)
  walk(r, ['woman_sat', 'timetable', 'woman_change'])
  expect(nodeOf(r)).toBe('train_q')
  for (const w of ['九時二分', '九時三十五分', '快速', '十時十五分']) expect(r.submit(w)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [...after, 'woman_train', 'platform', 'ask_ekiin', 'ekiin', 'woman_station'])
  r.choose(a)
  walk(r, ['okuni_line', 'woman_country', 'woman_hotel'])
  r.choose(a)
  walk(r, ['woman_ajisai'])
  r.choose(a)
  walk(r, ['woman_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day191-tourist playthrough', () => {
  it.each([
    [0, '九時十二分', [], 0],
    [1, '9時12分の各駅停車です', [], 1],
    ['slip', '九時十二分の電車がいいです', [], 0],
    ['slip', '九時四十二分', ['later_train', 'earlier'], 1],
  ] as const)('answer %s, typed %s: both targets taught, no flags', (answer, typed, after, a) => {
    for (const q of all) {
      const r = play(q, answer, typed, [...after], a)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes with no variants', () => {
    const where: Record<string, string[]> = {
      'g-doko-desuka': ['woman_ask', 'ask_ekiin', 'woman_station'],
      'g-okuni-wa-dochira': ['okuni_line', 'woman_hotel'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of all) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC).not.toContain('variants:')
  })

  it('slip: rapid casual directions get a note, then only the two slow polite answers', () => {
    const q = all[0]!
    const opts = choiceOf(q, 'c_answer').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_answer_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
