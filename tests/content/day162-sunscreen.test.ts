// Scripted playthrough of the real day162-sunscreen quest (content/quests/day162/sunscreen.yaml).
// Day 162, 夕方 at 駅前のスーパー (Mon 10 May; all profiles): sunscreen for the bike commute; opening a product box is
// the slip; cream (accept) | spray | both (branches). Targets g-ni-tsuite, g-wo-chuushin-ni, g-soretomo repeated, no
// variants. No flags.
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
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const inputOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 162,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day162/sunscreen.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-m')
}, 60000)

const play = (use: number, tester: number, answer: string, after: string, again = 0) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'corner', 'think', 'ask', 'staff_hi'])
  r.choose(use)
  walk(r, ['staff_rec'])
  r.choose(tester)
  if (tester === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tester_slip'])
    expect(nodeOf(r)).toBe('tester_again')
    r.choose(again)
  }
  walk(r, ['tester_ok'])
  expect(nodeOf(r)).toBe('type_q')
  for (const no of ['はい', 'どちらでも']) expect(r.submit(no), no).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, [after, 'reapply', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-ni-tsuite', 'g-wo-chuushin-ni', 'g-soretomo']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
}

describe('day162-sunscreen playthrough', () => {
  it('commute, tester, cream → the end', () => play(0, 0, 'クリームにします', 'cream'))
  it('weekend rides, ask, spray (branch) → the end', () => play(1, 1, 'スプレーでお願いします', 'spray'))
  it('both (branch) → the end', () => play(0, 1, '両方ください', 'both'))

  for (const again of [0, 1])
    it(`slip: opening a box gets a note, then only the two good options (again ${again})`, () => {
      expect(choiceOf(quest, 'tester').options.filter((o) => o.etiquette).length).toBe(1)
      expect(choiceOf(quest, 'tester_again').options).toHaveLength(2)
      for (const o of choiceOf(quest, 'tester_again').options) expect(o.etiquette).toBeFalsy()
      play(0, 2, 'クリーム', 'cream', again)
    })

  it('type_q branches: spray, then both', () => {
    expect(inputOf(quest, 'type_q').branches?.map((b) => b.next)).toEqual(['spray', 'both'])
  })

  it('targets on nodes every profile sees, no variants', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      expect(lineOf(q, 'ask').teachIds).toContain('grammar:g-ni-tsuite')
      expect(lineOf(q, 'ask').text.raw).toContain('日焼け止めについて')
      expect(lineOf(q, 'staff_hi').teachIds).toContain('grammar:g-wo-chuushin-ni')
      expect(lineOf(q, 'staff_hi').text.raw).toContain('二時ごろを中心に')
      expect(inputOf(q, 'type_q').teachIds).toContain('grammar:g-soretomo')
      expect(inputOf(q, 'type_q').text.raw).toContain('それともスプレー')
    }
  }, 120000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day162.yaml: the meeting 昼, then the supermarket 夕方 from the station; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day162.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day162-matsuda-meeting', 'day162-sunscreen', 'review'])
    expect(day.slots[1]).toEqual({ quest: 'day162-sunscreen', location: 'super', time: '夕方', spawn: 'station' })
  })
})
