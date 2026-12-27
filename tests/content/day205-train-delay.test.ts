// Scripted playthrough of the real day205-train-delay quest (content/quests/day205/train-delay.yaml) with QuestRunner.
// Day 205, 朝 at the town station (Tue 22 June, heavy rain; all profiles): trains twenty minutes late; a stranger asks
// the 駅員 about the next train and the 遅延証明書 (のでしょうか); the player messages 部長 (a chatty message is the
// slip); typed: when she'll get in (九時十分ごろ; 二十分 and 九時半 branch); 部長: with the certificate it won't count as
// late (ずに済む). Targets g-te-sumu, g-ni-shite-mo, g-no-deshou-ka on all-profile nodes with no variants. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day205/train-delay.yaml', 'utf8')
const TARGETS = ['g-te-sumu', 'g-ni-shite-mo', 'g-no-deshou-ka']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 205,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, msg: 0 | 1 | 'slip', again: 0 | 1, typed: string, via: string[]) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'board', 'n_calc', 'stranger', 'stranger_ask', 'ekiin_next', 'stranger_ask2', 'ekiin_paper', 'n_msg'])
  expect(nodeOf(r)).toBe('c_msg')
  if (msg === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_msg'])
    expect(nodeOf(r)).toBe('c_msg_again')
    r.choose(again)
  } else r.choose(msg)
  walk(r, ['b_reply'])
  expect(nodeOf(r)).toBe('time_q')
  for (const wrong of ['八時五十分です', '八時三十二分です', '十時です']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, [...via, 'b_ok', 'n_train', 'paper', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day205-train-delay playthrough', () => {
  it.each([
    [0, 0, '九時十分ごろです', []],
    [1, 0, '十分ぐらい遅れそうです', []],
    ['slip', 0, '二十分ぐらい遅れます', ['b_twenty']],
    ['slip', 1, '九時半までには着きます', ['b_safe']],
  ] as const)('message %s, again %s, typed %s: all targets taught, no flags', (msg, again, typed, via) => {
    for (const q of quests) {
      const r = play(q, msg, again, typed, [...via])
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-te-sumu': ['stranger', 'b_ok', 'close'],
      'g-ni-shite-mo': ['n_calc', 'stranger'],
      'g-no-deshou-ka': ['stranger_ask', 'stranger_ask2'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('slip: the chatty message gets a note, then only the two polite ones', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_msg').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_msg_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day205.yaml: train-delay is the town station 朝 slot before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day205.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day205-train-delay', location: 'station', time: '朝' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
