// Scripted playthrough of the real day150-miwa quest (content/quests/day150/miwa.yaml) with QuestRunner.
// Day 150, 夜 at home (Wed 28 Apr; profiles f-f, m-f, m-m): 美和さん brings 焼き菓子 from 東京駅 and her news (four days a
// week from home from May); calling it "almost a holiday" is the slip; she will help with the 柏餅 on the 5th. Review
// only (no target), no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day150/miwa.yaml', 'utf8')
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 150,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, react: 0 | 1 | 'slip', pick: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['bell', 'miwa_hi', 'miwa_bag'])
  choose(r, 'take', pick)
  walk(r, ['miwa_tokyo', 'miwa_stay', 'miwa_news'])
  if (react === 'slip') {
    choose(r, 'react', 2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    choose(r, 'react_again', pick)
  } else choose(r, 'react', react)
  walk(r, ['miwa_walk', 'miwa_gw'])
  choose(r, 'gw', pick)
  walk(r, ['miwa_kashiwa'])
  choose(r, 'kashiwa', pick)
  walk(r, ['miwa_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day150-miwa playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    ['slip', 0],
    ['slip', 1],
  ] as const)('react %s, picks %s: ends, no flags, no grammar target', (react, pick) => {
    for (const q of [ff, mf, mm]) {
      const r = play(q, react, pick)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday.some((t) => t.startsWith('grammar:'))).toBe(false)
    }
  })

  it('slip: "almost a holiday" gets a note, then only the two kind replies', () => {
    const opts = choiceOf(ff, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ほとんど休み')
    const again = choiceOf(ff, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('休みみたい')
  })

  it('profiles f-f, m-f, m-m (f-m has the haruto call); meets the authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    const nodes = Object.values(ff.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    const day = parseDayYaml(readFileSync('content/days/day150.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day150-miwa', location: 'home', time: '夜' })
    expect(day.slots[3]).toMatchObject({ review: true })
  })
})
