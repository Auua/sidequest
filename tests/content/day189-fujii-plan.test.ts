// Scripted playthrough of the real day189-fujii-plan quest (content/quests/day189/fujii-plan.yaml) with QuestRunner.
// Day 189, 夜 at home (Sun 6 June; profiles f-f, m-f, m-m): 藤井さん (her own 除湿機 arrived yesterday) saw the 紫陽花
// news; the player plans 月見寺 for Sat 12 June and 藤井さん asks to come; 「別にいいけど」 is the slip; 八時四十分 at
// グリーンハイツ's entrance for the 九時十二分 各駅停車; trainers for the stone steps; the そば屋. Repeats g-doko-ka.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day189/fujii-plan.yaml', 'utf8')
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 189,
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (q: CompiledQuest, a: 0 | 1, ask: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'f_hi'])
  r.choose(a)
  walk(r, ['f_news', 'f_where'])
  r.choose(a)
  walk(r, ['f_tsukimi'])
  r.choose(a)
  walk(r, ['f_ask'])
  expect(nodeOf(r)).toBe('c_ask')
  if (ask === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('c_ask_again')
    r.choose(a)
  } else r.choose(ask)
  walk(r, ['f_glad'])
  r.choose(a)
  walk(r, ['f_meet'])
  r.choose(a)
  walk(r, ['f_boots'])
  r.choose(a)
  walk(r, ['f_shoes'])
  r.choose(a)
  walk(r, ['f_soba', 'f_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day189-fujii-plan playthrough', () => {
  it('is for the profiles without ハルト', () => {
    expect(SRC).toContain('profiles: [f-f, m-f, m-m]')
    expect(SRC).not.toMatch(/ハルト|speaker: partner/)
    expect(SRC).not.toMatch(/^ +variants:/m)
  })

  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, ask %s: g-doko-ka repeated, no flags or scores', (a, ask) => {
    for (const q of [ff, mf, mm]) {
      const r = play(q, a, ask)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-doko-ka')
    }
  })

  it('slip: 別にいいけど gets a note, then only the two warm replies', () => {
    const opts = choiceOf(ff, 'c_ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(ff, 'c_ask_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
