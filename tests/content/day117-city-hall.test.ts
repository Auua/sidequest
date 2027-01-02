// Scripted playthrough of the real day117-city-hall quest (content/quests/day117/city-hall.yaml) with QuestRunner.
// Day 117, 昼 at the 市役所 (Fri 26 Mar, all profiles): renewing the マイナンバーカード's 電子証明書 with a booking at
// 十二時十五分; asking to be seen early is the slip; Vて済む／ないで（ずに）済む (target), ためには and ていただけませんか review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day117/city-hall.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 117,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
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
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())

const play = (early: number, pick: number, booking: string, woman: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'notice', 'think', 'lobby'])
  expect(r.submit(booking)).toEqual({ correct: true })
  walk(r, ['guide_ok', 'relief'])
  r.choose(early)
  if (early === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['early_slip'])
    expect(nodeOf(r)).toBe('early_again')
    r.choose(pick)
  }
  walk(r, ['called', 'clerk', 'clerk_pin'])
  r.choose(pick)
  walk(r, ['pin_ok', 'clerk_fast'])
  r.choose(pick)
  walk(r, ['clerk_slow', 'clerk_conv'])
  expect(r.submit(woman)).toEqual({ correct: true })
  walk(r, ['woman_how'])
  r.choose(pick)
  walk(r, ['woman_thanks', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day117-city-hall playthrough', () => {
  it.each([
    [0, 0, 'はい、十二時十五分に予約しています', '予約していたので、並ばずに済みました'],
    [1, 1, '予約しています', 'ネットで予約したんです'],
    [2, 0, 'はい、そうです', 'はい、予約していたので、待たずに済みました'],
    [2, 1, '12時15分の予約です', '予約していたので'],
  ])('early %i, pick %i: 済む taught, ためには and ていただけませんか reviewed, no flags', (early, pick, booking, woman) => {
    const r = play(early, pick, booking, woman)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-te-sumu', 'g-tame-ni-wa', 'g-te-moraemasen-ka']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: asking to be seen early gets a note, then only the two ways of waiting', () => {
    const opts = choiceOf('early').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeTruthy()
    expect(choiceOf('early_again').options).toHaveLength(2)
    expect(choiceOf('early_again').options.some((o) => o.text.raw.includes('先に'))).toBe(false)
  })

  it('every accepted answer goes on', () => {
    for (const [id, next] of [['yoyaku_q', 'guide_ok'], ['woman_q', 'woman_how']] as const) {
      const n = inputOf(id)
      expect(n.branches ?? []).toHaveLength(0)
      for (const a of n.accept) {
        const r = start(id)
        expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
        expect(nodeOf(r), a.raw).toBe(next)
      }
    }
  })

  it.each(['はい', '番号札を取ります', '予約していません', '十二時です'])('yoyaku_q rejects %s', (a) => {
    expect(start('yoyaku_q').submit(a)).toEqual({ correct: false })
  })

  it.each(['はい', 'そうなんです', '並ばずに済みました', '予約していなかったので'])('woman_q rejects %s', (a) => {
    expect(start('woman_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('notice').text.raw).toContain('次のお誕生日に有効期限を迎えます')
    expect(lineOf('notice').text.raw).toContain('更新するためには')
    expect(lineOf('think').text.raw).toContain('十二時十五分に予約しておいた')
    expect(lineOf('relief').text.raw).toContain('並ばずに済んだ')
    expect(lineOf('pin_ok').text.raw).toContain('申請書を書かないで済んだ')
    expect(lineOf('clerk_conv').text.raw).toContain('無料')
    expect(lineOf('clerk_conv').text.raw).toContain('来ないで済みます')
    expect(lineOf('close').text.raw).toContain('二十分で済んだ')
    for (const o of choiceOf('ask').options) expect(o.text.raw).toContain('ていただけませんか')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day117-city-hall')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day117.yaml: city hall is the first slot, away at 昼, before the junior plan and the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day117.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day117-city-hall', location: 'station', away: 'city-hall', time: '昼' })
    expect(day.slots[1]).toEqual({ quest: 'day117-junior-plan', location: 'office', time: '夕方' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
