// Scripted playthrough of the real day122-konbini quest (content/quests/day122/konbini.yaml).
// Day 122, 夜 at the town konbini (Wed 31 Mar; all profiles): paper plates, cups and chopsticks for Friday's 花見 and a
// welcome sweet for 藤井さん; two payments (typed), the point card (typed). Sets `welcome_sweet`. Going ahead of the
// customer who was called is the slip. わけだ and そのため review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day122/konbini.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (): StoryState => ({
  day: 122,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  other = await compileFixture(SRC, 'm-f')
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

describe('day122-konbini playthrough', () => {
  it.each([
    [0, 'cookies', '別々にお願いします', 'clerk_split', '持っていません', 'clerk_receipt'],
    [1, 'sakura_choco', 'お願いします', 'together', '作れますか', 'clerk_app'],
  ] as const)('pick %i (%s), typed %s / %s', (pick, flag, split, afterSplit, point, afterPoint) => {
    for (const q of [quest, other]) {
      const r = new QuestRunner(q, fresh())
      walk(r, ['open', 'plan', 'shelf', 'count', 'sign', 'sweets'])
      r.choose(pick)
      walk(r, ['queue'])
      r.choose(pick)
      walk(r, ['split_think'])
      expect(nodeOf(r)).toBe('split_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(split)).toEqual({ correct: true })
      if (afterSplit === 'together') walk(r, ['together'])
      walk(r, ['clerk_split'])
      expect(nodeOf(r)).toBe('point_q')
      expect(r.submit('はい')).toEqual({ correct: false })
      expect(r.submit(point)).toEqual({ correct: true })
      if (afterPoint === 'clerk_app') walk(r, ['clerk_app'])
      walk(r, ['clerk_receipt'])
      r.choose(pick)
      walk(r, ['clerk_choco', 'clerk_hanami'])
      r.choose(pick)
      walk(r, ['clerk_bye', 'close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual({ welcome_sweet: flag })
      for (const g of ['g-wake-da', 'g-sono-tame-ni']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: going to the new till first gets a note, then only the two polite options', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'queue_pick').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('すぐに隣のレジへ行く')
      const r = start(q, 'queue_pick')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      walk(r, ['queue_slip'])
      expect(nodeOf(r)).toBe('queue_again')
      expect(choiceOf(q, 'queue_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'queue_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('split_think')
      }
    }
  })

  it('canon in the text: the 花見 items, the receipt for 中村さん, the price notice', () => {
    expect(lineOf(other, 'plan').text.raw).toMatch(/紙皿と紙コップと割りばし.*立て替えて.*中村さんに会費から/)
    expect(lineOf(other, 'shelf').text.raw).toMatch(/二十枚入り[\s\S]*二十五個入り[\s\S]*三十膳入り/)
    expect(lineOf(other, 'count').text.raw).toContain('使えるわけだ')
    expect(lineOf(other, 'sign').text.raw).toContain('そのため、本日の夜は')
    expect(lineOf(other, 'clerk_receipt').text.raw).toContain('四百八十四円')
    expect(lineOf(other, 'close').text.raw).toContain('返してもらえるわけだ')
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

  it('day122.yaml: konbini 夜, second slot, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day122.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day122-konbini', location: 'konbini', time: '夜' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
