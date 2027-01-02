// Scripted playthrough of the real day104-laundry quest (content/quests/day104/laundry.yaml) with QuestRunner.
// Day 104, 夕方 at the コインランドリー (Sat 13 Mar, all profiles): the winter 毛布 and 布団カバー before spring; a young
// man about to move for his first job; 別に〜ない for every profile (ruling 9); offering to take his washing out is the
// slip; reads laundry_done (day 41).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day104/laundry.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 104,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'm-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (flags: StoryState['flags'], who: string, pick: number, what: string, middle: string[]) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['arrive', 'why', 'busy', 'man_sorry'])
  r.choose(pick)
  walk(r, ['owner_appear', 'owner_in', who])
  expect(nodeOf(r)).toBe('what_q')
  expect(r.submit('服です')).toEqual({ correct: false })
  expect(r.submit(what)).toEqual({ correct: true })
  walk(r, [...middle, 'owner_season', 'man_moving', 'man_job'])
  expect(nodeOf(r)).toBe('congrats_q')
  expect(r.submit('ありがとうございます')).toEqual({ correct: false })
  expect(r.submit('ご卒業おめでとうございます')).toEqual({ correct: true })
  walk(r, ['man_worry'])
  r.choose(pick)
  walk(r, ['man_relief', 'beep', 'man_done', 'start', 'owner_tip', 'man_leave', 'bench'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day104-laundry playthrough', () => {
  it('laundry_done: the owner remembers her; both items; 別に〜ない taught; no flags set', () => {
    const r = play({ laundry_done: true }, 'owner_knows', 0, '毛布と布団カバーです', [])
    expect(r.state.flags).toEqual({ laundry_done: true })
    expect(r.state.taughtToday).toContain('grammar:g-betsuni-nai')
    expect(r.state.taughtToday).toContain('grammar:g-te-oku')
    expect(r.state.taughtToday.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
  })

  it('unset: the owner greets a customer; one item branches to a line naming the other', () => {
    expect(play({}, 'owner_new', 1, '毛布です', ['owner_blanket']).state.flags).toEqual({})
    play({}, 'owner_new', 1, '布団カバーです', ['owner_cover'])
    expect(lineOf('owner_knows').text.raw).toContain('一月')
    expect(lineOf('owner_new').text.raw).not.toContain('一月')
  })

  it('slip: offering to take his washing out gets a note, then only the two ways of waiting', () => {
    expect(choiceOf('wait_reply').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('wait_reply')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('wait_again')
    const again = choiceOf('wait_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('出しておき'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('wait_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('owner_appear')
    }
  })

  it('ruling 9: 別に〜ない on lines every profile sees, and canon prices from day 41', () => {
    expect(lineOf('owner_in').text.raw).toContain('別に謝らなくていい')
    expect(lineOf('man_moving').text.raw).toContain('別に大変じゃない')
    expect(lineOf('man_worry').text.raw).toContain('別に心配いらない')
    expect(lineOf('start').text.raw).toContain('百円玉を十枚')
    expect(lineOf('start').text.raw).toContain('七十分')
  })

  it('compiles for every profile, has its 夕方 slot and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day104-laundry')
    const day = parseDayYaml(readFileSync('content/days/day104.yaml', 'utf8'))
    expect(day.slots).toContainEqual(expect.objectContaining({ quest: 'day104-laundry', location: 'station', away: 'coin-laundry', time: '夕方' }))
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) {
      if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
      if (n.type === 'line' || n.type === 'choice') expect(n.text?.raw ?? '').not.toContain('ハルト')
    }
  }, 120000)
})
