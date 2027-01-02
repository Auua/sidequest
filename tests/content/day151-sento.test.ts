// Scripted playthrough of the real day151-sento quest (content/quests/day151/sento.yaml) with QuestRunner.
// Day 151, 夕方 at the 銭湯 (Thu 29 Apr, 昭和の日, all profiles): her second visit, the 番台 remembers her, 菖蒲湯 on 5 May,
// photographing the mural is the slip, the regular from December (male variant), the milk per sento_milk (unset →
// コーヒー牛乳). Review only, no flags set.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day151/sento.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (flags: Record<string, string>): StoryState => ({
  day: 151,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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
const choose = (r: QuestRunner, id: string, i: number) => {
  expect(nodeOf(r)).toBe(id)
  r.choose(i)
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, flags: Record<string, string>, photo: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['open', 'noren', 'bandai_hi'])
  choose(r, 'pay', pick)
  walk(r, ['bandai_pay', 'bandai_shobu'])
  choose(r, 'shobu', pick)
  walk(r, ['bandai_back', 'undress'])
  if (photo === 'slip') {
    choose(r, 'photo', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['photo_slip'])
    choose(r, 'photo_again', pick)
  } else choose(r, 'photo', photo)
  walk(r, ['wash', 'soak', 'regular', 'regular_shobu'])
  choose(r, 'reply', pick)
  walk(r, ['regular_bye', flags.sento_milk === 'fruit' ? 'milk_fruit' : 'milk_coffee', 'outside'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day151-sento playthrough', () => {
  it.each([
    [{ sento_milk: 'coffee', sento_visited: 'true' }, 0, 0],
    [{ sento_milk: 'fruit', sento_visited: 'true' }, 1, 1],
    [{}, 'slip', 0],
    [{ sento_milk: 'fruit' }, 'slip', 1],
  ] as const)('flags %o, photo %s, picks %s: ends, flags unchanged, no grammar target', (flags, photo, pick) => {
    for (const q of [fm, mm]) {
      const r = play(q, { ...flags }, photo, pick)
      expect(r.state.flags).toEqual({ ...flags })
      expect(r.state.taughtToday.some((t) => t.startsWith('grammar:'))).toBe(false)
    }
  })

  it('the milk follows sento_milk; 菖蒲湯 on the 5th; the 番台 remembers the ゆず湯', () => {
    expect(lineOf(fm, 'milk_coffee').text.raw).toContain('コーヒー牛乳')
    expect(lineOf(fm, 'milk_fruit').text.raw).toContain('フルーツ牛乳')
    expect(lineOf(fm, 'bandai_shobu').text.raw).toContain('こどもの日は、菖蒲湯')
    expect(lineOf(fm, 'bandai_hi').text.raw).toContain('ゆず湯')
  })

  it('male players: the blue curtain and the older man', () => {
    expect(lineOf(fm, 'noren').text.raw).toContain('赤いのれん')
    expect(lineOf(mm, 'noren').text.raw).toContain('青いのれん')
    for (const id of ['regular', 'regular_shobu', 'regular_bye']) {
      expect(lineOf(fm, id).speaker).not.toEqual(lineOf(mm, id).speaker)
    }
    expect(lineOf(mm, 'wash').text.raw).toContain('お父さん')
  })

  it('slip: a photo in the changing room gets a note, then only the two phone-away options', () => {
    const opts = choiceOf(fm, 'photo').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('撮ろう')
    const again = choiceOf(fm, 'photo_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('撮')
  })

  it('meets the authoring minimums; the slot is the sento 夕方', () => {
    const nodes = Object.values(fm.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day151.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day151-sento', location: 'sento', time: '夕方' })
  })
})
