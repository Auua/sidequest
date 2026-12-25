// Scripted playthrough of the real day135-bicycle quest (content/quests/day135/bicycle.yaml) with QuestRunner.
// Day 135, 夕方 at 駅前の自転車屋 (Tue 13 Apr, all profiles): the 店長's city bike (ぞ), the typed price tag (と書いて
// あります; 三万円ぐらい → b_about), asking ¥10,000 off is the slip, the lock and helmet, 防犯登録 (ことが), 藤井さん's
// light bike, the ride home (ことが). Targets g-zo and g-koto-nominal on every path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day135/bicycle.yaml', 'utf8')
let fm: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 135,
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

const play = (q: CompiledQuest, price: string, after: string, decide: 'ride' | 'take' | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hi'])
  r.choose(decide === 'take' ? 1 : 0)
  walk(r, ['t_city', 'think', 't_glasses', 'tag'])
  expect(nodeOf(r)).toBe('price')
  expect(r.submit('二万円です')).toEqual({ correct: false })
  expect(r.submit(price)).toEqual({ correct: true })
  walk(r, [after])
  expect(nodeOf(r)).toBe('decide')
  if (decide === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['decide_slip'])
    expect(nodeOf(r)).toBe('decide_again')
    r.choose(0)
    walk(r, ['ride'])
  } else if (decide === 'ride') {
    r.choose(0)
    walk(r, ['ride'])
  } else r.choose(1)
  walk(r, ['t_good', 't_lock', 't_helmet', 't_register', 'form', 't_id'])
  r.choose(decide === 'take' ? 1 : 0)
  walk(r, ['t_sticker', 'note', 't_rain'])
  expect(nodeOf(r)).toBe('fujii')
  r.choose(decide === 'slip' ? 1 : 0)
  walk(r, ['t_used', 'pay', 'home'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day135-bicycle playthrough', () => {
  it.each([
    ['二万九千八百円と書いてあります', 't_price', 'ride'],
    ['29800円です', 't_price', 'take'],
    ['だいたい三万円です', 'b_about', 'slip'],
  ] as const)('price %s → %s, decide %s; targets taught, no flags', (price, after, decide) => {
    for (const q of [fm, mm]) {
      const r = play(q, price, after, decide)
      expect(r.state.flags).toEqual({})
      for (const g of ['g-zo', 'g-koto-nominal', 'g-to-kaite-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: asking ten thousand off gets a note, then only the two polite options', () => {
    const opts = choiceOf(fm, 'decide').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('一万円')
    const again = choiceOf(fm, 'decide_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.text.raw).not.toContain('安く')
  })

  it('ぞ and ことは／が／を on 店長 and narration lines every profile sees', () => {
    for (const q of [fm, mm]) {
      expect(lineOf(q, 't_city').text.raw).toContain('丈夫だぞ')
      expect(lineOf(q, 't_lock').text.raw).toContain('つけたほうがいいぞ')
      expect(lineOf(q, 't_rain').text.raw).toContain('滑るぞ')
      expect(lineOf(q, 'think').text.raw).toContain('乗ることは')
      expect(lineOf(q, 't_register').text.raw).toContain('することが')
      expect(lineOf(q, 't_rain').text.raw).toContain('かけることを')
    }
  })
})
