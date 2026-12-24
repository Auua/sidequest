// Scripted playthrough of the real day98-back quest (content/quests/day98/back.yaml) with QuestRunner.
// Day 98, 夕方 back in town (Sun 7 Mar, all profiles): the 十二時 train back, 佐藤さん kept a parcel (typed thanks),
// the 米寿 report (typed; the ちゃんちゃんこ branch), 母's お饅頭 (余ったので is the slip). No flags; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day98/back.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 98,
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

const play = (q: CompiledQuest, report: string, middle: string, pick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['train', 'walk', 'sato_door', 'sato_parcel'])
  expect(nodeOf(r)).toBe('parcel_thanks')
  expect(r.submit('ただいま')).toEqual({ correct: false })
  expect(r.submit('預かってくださって、ありがとうございます')).toEqual({ correct: true })
  walk(r, ['sato_box', 'book'])
  expect(nodeOf(r)).toBe('sato_ask')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit(report)).toEqual({ correct: true })
  walk(r, [middle])
  r.choose(pick)
  walk(r, ['sato_manju'])
  r.choose(pick)
  walk(r, ['sato_miwa'])
  r.choose(pick)
  walk(r, ['room', 'photo', 'week'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day98-back playthrough', () => {
  it.each([
    ['みんなでお祝いしてきました', 'sato_glad', 0],
    ['祖父がとても喜んでくれました', 'sato_glad', 1],
    ['黄色いちゃんちゃんこを着てくれました', 'sato_yellow', 0],
  ])('report %s → %s; no flags, sato +1, review grammar taught', (report, middle, pick) => {
    for (const q of [quest, other]) {
      const r = play(q, report, middle, pick)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-te-oku', 'g-te-kimasu', 'g-uchi-soto-family']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: 余ったので gets a note, then only the two kind hand-overs', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'omiyage').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('余った')
      const r = start(q, 'omiyage')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('omiyage_again')
      expect(choiceOf(q, 'omiyage_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'omiyage_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('sato_manju')
      }
    }
  })

  it('canon: the 十二時 train, in town at 四時半, 佐藤さん kept the parcel, 田中先輩 for two more weeks', () => {
    expect(lineOf(quest, 'train').text.raw).toContain('十二時の新幹線')
    expect(lineOf(quest, 'walk').text.raw).toContain('四時半')
    expect(lineOf(quest, 'sato_parcel').text.raw).toContain('預かっておいた')
    expect(lineOf(quest, 'week').text.raw).toContain('あと二週間')
  })

  it('f-m: ハルト replies to the photo; other profiles: no partner', async () => {
    expect(lineOf(quest, 'photo').text.raw).toContain('ハルト')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day98-back')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day98.yaml: home 夕方 with spawn: station after the 実家, then the review at home', () => {
    const day = parseDayYaml(readFileSync('content/days/day98.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day98-back', location: 'home', time: '夕方', spawn: 'station' })
    expect(day.slots[2]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
