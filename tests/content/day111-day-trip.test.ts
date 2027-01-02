// Scripted playthrough of the real day111-day-trip quest (content/quests/day111/day-trip.yaml) with QuestRunner.
// Day 111, 朝 (Sat 20 Mar, the 三連休; all profiles, f-m with ハルト): the timetable (the direct 九時十二分 各駅停車; a
// 快速 answer branches), the rucksack on a crowded train (the slip), the おばあさん going to お墓参り, 母's お守り errand.
// ついでに taught.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day111/day-trip.yaml', 'utf8')
let fm: CompiledQuest
let ff: CompiledQuest
const fresh = (): StoryState => ({
  day: 111,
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

const play = (q: CompiledQuest, answer: string, via: string, bag: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'crowd', 'timetable'])
  expect(nodeOf(r)).toBe('which_q')
  expect(r.submit('十時')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [via, 'board'])
  r.choose(bag)
  if (bag === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['bag_slip'])
    expect(nodeOf(r)).toBe('bag_again')
    r.choose(0)
  }
  walk(r, ['bag_ok', 'depart', 'seats', 'lady_hi', 'lady_higan'])
  r.choose(0)
  walk(r, ['lady_soba', 'mama_line', 'yota', 'soba_plan', 'window', 'arrive'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day111-day-trip playthrough', () => {
  it.each([
    ['九時十二分の各駅停車', 'direct', 0],
    ['各駅停車に乗ろう', 'direct', 1],
    ['快速', 'kaisoku_no', 0],
    ['九時二分の快速にしよう', 'kaisoku_no', 2],
  ])('%s → %s (bag %i); no flags, ついでに taught on both profiles', (answer, via, bag) => {
    for (const q of [fm, ff]) {
      const r = play(q, answer, via, bag)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-tsuide-ni')
    }
  })

  it('slip: keeping the rucksack on gets a note, then only the two good options', () => {
    const opts = choiceOf(ff, 'bag').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('背負ったまま')
    expect(choiceOf(ff, 'bag_again').options).toHaveLength(2)
  })

  it('canon: the timetable, ついでに in three forms, f-m with ハルト and others alone', () => {
    const tt = lineOf(ff, 'timetable').text.raw
    for (const s of ['九時十二分　各駅停車　月見町行き', '月見町着　十時十五分', 'さくら台で乗り換え']) expect(tt).toContain(s)
    expect(lineOf(ff, 'lady_soba').text.raw).toContain('お墓参りのついでに')
    expect(lineOf(ff, 'mama_line').text.raw).toContain('月見町に行くついでに')
    expect(lineOf(ff, 'soba_plan').text.raw).toContain('お寺に行ったついでに')
    expect(lineOf(fm, 'soba_plan').text.raw).toContain('寺に行ったついでに')
    expect(lineOf(ff, 'open').text.raw).toContain('一人で')
    expect(lineOf(fm, 'open').text.raw).toContain('ハルトと')
    for (const n of Object.values(ff.nodes)) if (n.type === 'line') expect(n.text.raw).not.toContain('ハルト')
  })

  it('typed: wrong trains and empty answers are rejected', () => {
    for (const bad of ['九時', '十時十五分', '特急', 'はい', 'わからない']) {
      const r = new QuestRunner({ ...ff, start: 'which_q' }, fresh())
      expect(r.submit(bad), bad).toEqual({ correct: false })
    }
  })

  it('is for all profiles and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m', 'f-f', 'm-f', 'm-m'])
    const nodes = Object.values(ff.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day111.yaml: the trip is the first slot, away on the local train at 朝', () => {
    const day = parseDayYaml(readFileSync('content/days/day111.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day111-day-trip', location: 'station', away: 'train-local', time: '朝' })
  })
})
