// Scripted playthrough of the real day91-sato-tea quest (content/quests/day91/sato-tea.yaml) with QuestRunner.
// Day 91, 夕方 at 佐藤さん's (Sun 28 Feb, all profiles): apple cake and tea after 美和's move; あいだ／あいだに,
// とおりに review; saying 美和 should have come back sooner is the slip. Reads miwa_rest; sato +1.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day91/sato-tea.yaml', 'utf8')
let quest: CompiledQuest
let other: CompiledQuest
const fresh = (flags: Record<string, string> = {}): StoryState => ({
  day: 91,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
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

const play = (q: CompiledQuest, flags: Record<string, string>, rest: string[], pick: number) => {
  const r = new QuestRunner(q, fresh(flags))
  walk(r, ['arrive', 'sato_door', 'cake', 'miwa_cake'])
  r.choose(pick)
  walk(r, ['miwa_leave', 'sato_wrap', 'alone', 'sato_lonely'])
  r.choose(pick)
  walk(r, ['sato_glad', 'sato_day', ...rest, 'sato_plans'])
  r.choose(pick)
  walk(r, ['sato_beiju'])
  r.choose(pick)
  walk(r, ['sato_close', 'home'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day91-sato-tea playthrough', () => {
  it.each([
    [{ miwa_rest: 'help' }, ['sato_rest'], 0],
    [{ miwa_rest: 'call' }, [], 1],
    [{}, [], 0],
  ])('with %o: extra %o; sato +1, no flags set, grammar taught', (flags, rest, pick) => {
    for (const q of [quest, other]) {
      const r = play(q, flags, rest, pick)
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ sato: 1 })
      for (const g of ['g-aida-ni', 'g-toori-ni', 'g-darake']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: blaming 美和 gets a note, then only the two kind replies', () => {
    for (const q of [quest, other]) {
      expect(choiceOf(q, 'reply').options.filter((o) => o.etiquette).length).toBe(1)
      const r = start(q, 'reply')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('reply_again')
      expect(choiceOf(q, 'reply_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'reply_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('sato_glad')
      }
    }
  })

  it('あいだ (duration) and あいだに (a point within), とおりに review', () => {
    expect(lineOf(quest, 'cake').text.raw).toContain('片付けているあいだに')
    expect(lineOf(quest, 'cake').text.raw).toContain('習ったとおりに')
    expect(lineOf(quest, 'miwa_cake').text.raw).toContain('東京にいたあいだ')
    expect(lineOf(quest, 'sato_lonely').text.raw).toContain('東京にいたあいだ、')
    expect(lineOf(quest, 'sato_beiju').text.raw).toContain('帰っているあいだに')
  })

  it('the 米寿 plans match canon: Saturday morning home, back Sunday', () => {
    const opts = choiceOf(quest, 'plans').options.map((o) => o.text.raw)
    expect(opts[0]).toContain('土曜日の朝')
    expect(opts[1]).toContain('日曜日に帰ってきます')
    for (const o of opts) expect(o).toContain('祖父')
  })

  it('f-m: 佐藤さん mentions the boyfriend; other profiles: no partner', async () => {
    expect(lineOf(quest, 'sato_day').text.raw).toContain('彼も来てくれた')
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'sato_day').text.raw, p).toContain('働き者')
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ|彼も/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day91-sato-tea')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day91.yaml: home 夕方 after the move, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day91.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day91-sato-tea', location: 'home', time: '夕方' })
    expect(day.slots[2]).toMatchObject({ review: true })
  })
})
