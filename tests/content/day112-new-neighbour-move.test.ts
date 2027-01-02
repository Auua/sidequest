// Scripted playthrough of the real day112-new-neighbour-move quest (content/quests/day112/new-neighbour-move.yaml).
// Day 112, 夕方 at home (Sun 21 Mar; all profiles): 石井くん, the student in 206 next to 山口さん, moves out (asking about
// his salary is the slip); typed farewell; みどり管理's notice: a new resident on 3 April. あの／その (文脈指示) and
// ということだ taught on every path (ruling 9). No flags; yamaguchi +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day112/new-neighbour-move.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 112,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-m')
}, 60000)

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
const start = (q: CompiledQuest, id: string) => new QuestRunner({ ...q, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

describe('day112-new-neighbour-move playthrough', () => {
  it.each([
    [0, 'お元気で'],
    [1, '長野でも、がんばってください'],
    [0, 'こちらこそ、ありがとうございました。お体に気をつけてください'],
  ])('pick %i, farewell %s; yamaguchi +1, no flags, both targets taught', (pick, wish) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['home', 'yama_hello'])
      r.choose(pick)
      walk(r, ['yama_ano', 'yama_info', 'yama_quake'])
      r.choose(pick)
      walk(r, ['ishii_come', 'ishii_hello'])
      r.choose(pick)
      walk(r, ['ishii_sono', 'ishii_room'])
      expect(nodeOf(r)).toBe('wish_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(wish)).toEqual({ correct: true })
      walk(r, ['ishii_bye', 'truck_go', 'notice', 'notice_doc', 'yama_toiu', 'yama_akibeya', 'yama_who'])
      r.choose(pick)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ yamaguchi: 1 })
      for (const g of ['g-a-so-bunmyaku', 'g-to-iu-koto-da']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: asking about his pay gets a note, then only the two kind words', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'greet').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('給料')
      const r = start(q, 'greet')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['greet_slip'])
      expect(nodeOf(r)).toBe('greet_again')
      expect(choiceOf(q, 'greet_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'greet_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('ishii_sono')
      }
    }
  })

  it('targets and canon in the text: あの子, あの時の地震, その話, ということだ, room 206, 3 April', () => {
    expect(lineOf(other, 'yama_ano').text.raw).toContain('あの子')
    expect(lineOf(other, 'yama_quake').text.raw).toContain('あの時の地震')
    expect(lineOf(other, 'ishii_sono').text.raw).toContain('その話')
    expect(lineOf(other, 'yama_toiu').text.raw).toContain('入居されるということです')
    expect(lineOf(other, 'yama_akibeya').text.raw).toContain('空き部屋ということね')
    expect(lineOf(other, 'notice_doc').text.raw).toContain('四月三日（土曜日）、二〇六号室')
    expect(choiceOf(other, 'who').text?.raw).toContain('山口さんの隣')
  })

  it('compiles for every profile, no partner, meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day112.yaml: home 夕方 after the おはぎ, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day112.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day112-new-neighbour-move', location: 'home', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
