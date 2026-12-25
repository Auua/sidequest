// Scripted playthrough of the real day149-bike-flat quest (content/quests/day149/bike-flat.yaml).
// Day 149, 夕方 at 駅前の自転車屋 (Tue 27 Apr; station away slot, all profiles): a flat back tyre; the 店長: 指で押して
// ごらん, 水の中に入れてごらん, 自分で入れてごらん (target g-te-goran on every path); a small nail; 千円; 月に一回 (typed).
// Blaming the bicycle is the slip. Reads commute_rain (walk → c_walk; ride / unset → c_ride). Sets no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 149,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day149/bike-flat.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
}, 60000)

const toReact = (r: QuestRunner, commute: 'c_walk' | 'c_ride', hi = '後ろのタイヤがパンクしたみたいなんです') => {
  walk(r, ['open', commute, 'push'])
  expect(nodeOf(r)).toBe('t_hi')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('前のタイヤがパンクしました')).toEqual({ correct: false })
  expect(r.submit(hi)).toEqual({ correct: true })
  walk(r, ['t_press', 'p_soft', 't_tube', 'p_bubble', 't_nail'])
}
const finish = (r: QuestRunner, fujii: number, flags: Record<string, string>) => {
  walk(r, ['t_fix', 'wait', 't_fujii'])
  r.choose(fujii)
  walk(r, ['t_good', 't_air', 't_pump', 'p_pump'])
  expect(nodeOf(r)).toBe('air_q')
  expect(r.submit('毎日です')).toEqual({ correct: false })
  expect(r.submit('月に一回です')).toEqual({ correct: true })
  walk(r, ['pay', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual(flags)
  expect(r.state.taughtToday).toContain('grammar:g-te-goran')
}

describe('day149-bike-flat playthrough', () => {
  const cases: [Record<string, string>, 'c_walk' | 'c_ride'][] = [
    [{ commute_rain: 'walk' }, 'c_walk'],
    [{ commute_rain: 'ride' }, 'c_ride'],
    [{}, 'c_ride'],
  ]
  for (const [flags, commute] of cases)
    for (const react of [0, 1])
      it(`commute_rain ${flags.commute_rain ?? 'unset'} → ${commute}, react ${react} → the end; target taught; flags unchanged`, () => {
        const r = new QuestRunner(quest, fresh(flags))
        toReact(r, commute, react ? 'パンクしちゃいました' : '後ろのタイヤがパンクしたみたいなんです')
        r.choose(react)
        finish(r, react, flags)
      })

  it('slip: blaming the bicycle gets a note and an answer from the 店長, then only the two other replies', () => {
    const opts = choiceOf(quest, 'react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('この自転車、弱いんですね')
    const r = new QuestRunner(quest, fresh())
    toReact(r, 'c_ride')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip'])
    expect(nodeOf(r)).toBe('again')
    expect(choiceOf(quest, 'again').options).toHaveLength(2)
    r.choose(0)
    finish(r, 0, {})
  })

  it('target and canon in the text', () => {
    expect(lineOf(quest, 't_press').text.raw).toContain('指で押してごらん')
    expect(lineOf(quest, 't_tube').text.raw).toContain('入れてごらん')
    expect(lineOf(quest, 't_pump').text.raw).toContain('自分で入れてごらん')
    expect(lineOf(quest, 't_fix').text.raw).toContain('パンク修理で、千円')
    expect(lineOf(quest, 't_air').text.raw).toContain('月に一回は、空気を入れな')
    expect(lineOf(quest, 't_nail').text.raw).toContain('小さい釘が刺さってた')
  })

  it('compiles for every profile, no variants, no partner, meets the authoring minimums', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day149.yaml: showroom 昼, then the bike shop at the station 夕方; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day149.yaml', 'utf8'))
    expect(day.slots[0]).toMatchObject({ quest: 'day149-showroom' })
    expect(day.slots[1]).toEqual({ quest: 'day149-bike-flat', location: 'station', away: 'bike-shop', time: '夕方' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
