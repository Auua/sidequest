// Scripted playthrough of the real day146-sato-kashiwa quest (content/quests/day146/sato-kashiwa.yaml) with QuestRunner.
// Day 146, 夕方 at グリーンハイツ (Sat 24 Apr, all profiles): 佐藤さん's 柏の葉; she will make 柏餅 with 蓮くん for こども
// の日 and invites the player for the 5th; suggesting she just buy them is the slip. Target g-kara-tsukurareru on
// all-profile lines on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day146/sato-kashiwa.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 146,
  completedToday: [],
  taughtToday: [],
  flags: {},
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

const play = (q: CompiledQuest, ask: 0 | 1, react: 0 | 1 | 'slip', leaf: 0 | 1, reply: 0 | 1) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 's_hello', 'bag'])
  r.choose(ask)
  walk(r, ['s_kashiwa'])
  expect(nodeOf(r)).toBe('react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(1)
  } else r.choose(react)
  walk(r, ['s_made', 's_anko'])
  r.choose(leaf)
  walk(r, ['s_leaf', 's_meaning', 's_invite'])
  r.choose(reply)
  walk(r, [reply === 0 ? 's_bring' : 's_help', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day146-sato-kashiwa playthrough', () => {
  it.each([
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 'slip', 1, 0],
    [1, 'slip', 0, 1],
  ] as const)('ask %s, react %s, leaf %s, reply %s: target taught, no flags', (ask, react, leaf, reply) => {
    for (const q of [fm, mm]) {
      const r = play(q, ask, react, leaf, reply)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-kara-tsukurareru')
    }
  })

  it('the target sits on lines every profile sees; the leaf is not eaten', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 's_made').text.raw).toContain('上新粉から作られる')
      expect(lineOf(q, 's_made').text.raw).toContain('お米から作られた粉')
      expect(lineOf(q, 's_anko').text.raw).toContain('小豆から作られる')
      expect(lineOf(q, 's_leaf').text.raw).toContain('葉っぱは食べない')
    }
  })

  it('slip: "buying is easier" gets a note, then only the two kind options', () => {
    const opts = choiceOf(fm, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('買ったほうが楽')
    const again = choiceOf(fm, 'react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('買ったほうが')
  })
})
