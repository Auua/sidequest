// Scripted playthrough of the real day163-gym quest (content/quests/day163/gym.yaml).
// Day 163, 夕方 at 駅前のジム (Tue 11 May; all profiles): reads gym_member (true → member | false/unset → one-day trial,
// ending with join (gym_member true) | think it over (false)); minutes on the bike (typed, ≤ 三十分; more → the rule and
// back); leaving the towel on the bike is the slip. Targets g-zurai, g-toka-toka, g-tsumori-de on shared nodes.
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (flags: Record<string, boolean> = {}): StoryState => ({
  day: 163,
  completedToday: [],
  taughtToday: [],
  flags: { ...flags },
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

const SRC = readFileSync('content/quests/day163/gym.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-f')
}, 60000)

/** Plays to end_check's outcome; returns the runner. */
const play = (flags: Record<string, boolean>, stretch: number, mins: string, opts: { long?: boolean; again?: number } = {}) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['open'])
  if (flags.gym_member) walk(r, ['m_hi', 'm_card'])
  else walk(r, ['t_hi', 't_card'])
  walk(r, ['crowd'])
  expect(nodeOf(r)).toBe('bike_q')
  for (const no of ['はい', '三時間']) expect(r.submit(no), no).toEqual({ correct: false })
  if (opts.long) {
    expect(r.submit('一時間です')).toEqual({ correct: true })
    walk(r, ['bike_rule'])
    expect(nodeOf(r)).toBe('bike_q')
  }
  expect(r.submit(mins)).toEqual({ correct: true })
  walk(r, ['bike_ok'])
  r.choose(stretch)
  if (stretch === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['stretch_slip'])
    expect(nodeOf(r)).toBe('stretch_again')
    r.choose(opts.again ?? 0)
  }
  walk(r, ['s_staff', 's_player', 's_tip', 's_try', 's_reply'])
  for (const g of ['g-zurai', 'g-toka-toka', 'g-tsumori-de']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  return r
}

describe('day163-gym playthrough', () => {
  it('member (gym_member true) → the usual greeting and m_bye; flag unchanged', () => {
    const r = play({ gym_member: true }, 0, '二十分ぐらいです')
    walk(r, ['m_bye', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({ gym_member: true })
  })

  for (const [label, flags] of [['unset', {}], ['false', { gym_member: false }]] as const)
    for (const k of [0, 1])
      it(`gym_member ${label} → one-day trial; ${k ? 'think it over (false)' : 'join (true)'}`, () => {
        const r = play(flags, 1, k ? '30分にします' : '三十分まで')
        expect(nodeOf(r)).toBe('t_join')
        r.choose(k)
        walk(r, [k ? 't_no' : 't_yes', 'close'])
        expect(r.view().kind).toBe('end')
        expect(r.state.flags.gym_member).toBe(k === 0)
      })

  it('more than the 三十分 sign → the rule, then back to the question', () => {
    const r = play({ gym_member: true }, 0, '十五分', { long: true })
    walk(r, ['m_bye', 'close'])
  })

  for (const again of [0, 1])
    it(`slip: leaving the towel on the bike gets a note, then only the two free-the-bike options (again ${again})`, () => {
      expect(choiceOf(quest, 'stretch').options.filter((o) => o.etiquette).length).toBe(1)
      expect(choiceOf(quest, 'stretch_again').options).toHaveLength(2)
      for (const o of choiceOf(quest, 'stretch_again').options) expect(o.etiquette).toBeFalsy()
      const r = play({ gym_member: true }, 2, '二十分', { again })
      walk(r, ['m_bye', 'close'])
    })

  it('targets on shared nodes every profile sees, no variants', async () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual([...ALL_PROFILES])
    for (const [id, n] of Object.entries(src.nodes)) expect('variants' in n && n.variants, id).toBeFalsy()
    const at: [string, string, string][] = [
      ['s_player', 'g-zurai', '回しづらい'],
      ['s_tip', 'g-toka-toka', 'テレビを見ながらとか、お風呂のあととか'],
      ['s_reply', 'g-tsumori-de', '毎日続けるつもりで'],
    ]
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const [id, g, phrase] of at) {
        expect(lineOf(q, id).teachIds, `${p} ${id}`).toContain(`grammar:${g}`)
        expect(lineOf(q, id).text.raw, `${p} ${id}`).toContain(phrase)
      }
    }
  }, 120000)

  it('meets the authoring minimums', () => {
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day163.yaml: the slides 昼, then the gym 夕方 from the station; review last', () => {
    const day = parseDayYaml(readFileSync('content/days/day163.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day163-fujii-slides', 'day163-gym', 'review'])
    expect(day.slots[1]).toEqual({ quest: 'day163-gym', location: 'station', away: 'gym', time: '夕方' })
  })
})
