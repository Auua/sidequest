// Scripted playthrough of the real day98-grandma-morning quest (content/quests/day98/grandma-morning.yaml) with
// QuestRunner. Day 98, 朝 at the 実家 (Sun 7 Mar, all profiles): おばあちゃん's stories of 父 as a boy and of the town;
// Vたものだ, Vてくる／Vていく (change), ように見える review; cutting her story short is the slip. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day98/grandma-morning.yaml', 'utf8')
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

const play = (q: CompiledQuest, pick: number) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['intro', 'mama_morning', 'engawa', 'oba_morning'])
  r.choose(pick)
  walk(r, ['oba_river', 'oba_late'])
  r.choose(pick)
  walk(r, ['oba_dad', 'change', 'oba_town', 'oba_shops'])
  r.choose(pick)
  walk(r, ['oba_future'])
  r.choose(pick)
  walk(r, ['oba_advice', 'oba_spring'])
  r.choose(pick)
  walk(r, ['mama_call', 'oba_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day98-grandma-morning playthrough', () => {
  it.each([0, 1])('option %i throughout: reaches the end, no flags, all grammar taught', (pick) => {
    for (const q of [quest, other]) {
      const r = play(q, pick)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of ['g-ta-mono-da', 'g-te-kuru-iku-henka', 'g-you-ni-mieru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: その話、前にも聞いたよ gets a note, then only the two listening replies', () => {
    for (const q of [quest, other]) {
      const opts = choiceOf(q, 'react').options
      expect(opts.filter((o) => o.etiquette).length).toBe(1)
      expect(opts[2]?.text.raw).toContain('前にも聞いた')
      const r = start(q, 'react')
      r.choose(2)
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('react_again')
      expect(choiceOf(q, 'react_again').options).toHaveLength(2)
      for (const i of [0, 1]) {
        const s = start(q, 'react_again')
        s.choose(i)
        expect(nodeOf(s)).toBe('oba_dad')
      }
    }
  })

  it('たものだ (past habit) and てくる／ていく in the change sense, ように見える review', () => {
    expect(lineOf(quest, 'oba_river').text.raw).toContain('泳いだものよ')
    expect(lineOf(quest, 'oba_late').text.raw).toContain('呼んだものだわ')
    expect(lineOf(quest, 'oba_advice').text.raw).toContain('悩んだものよ')
    expect(lineOf(quest, 'oba_town').text.raw).toContain('変わってきた')
    expect(lineOf(quest, 'oba_town').text.raw).toContain('増えてきて')
    expect(lineOf(quest, 'oba_shops').text.raw).toContain('さびしくなってきた')
    expect(lineOf(quest, 'oba_future').text.raw).toContain('変わっていく')
    expect(lineOf(quest, 'oba_future').text.raw).toContain('ように見える')
    expect(lineOf(quest, 'change').text.raw).toContain('増えたように見える')
  })

  it('canon: おばあちゃん tells of 父 (お父さん) as a boy; the train back at 十二時; お饅頭 for 佐藤さん', () => {
    expect(lineOf(quest, 'oba_river').text.raw).toContain('お父さんの子どものころ')
    expect(lineOf(quest, 'mama_call').text.raw).toContain('十二時')
    expect(lineOf(quest, 'mama_call').text.raw).toContain('佐藤さん')
    expect(lineOf(quest, 'oba_morning').text.raw).toContain('黄色いちゃんちゃんこ')
  })

  it('no partner anywhere, every profile the same', async () => {
    for (const p of ALL_PROFILES) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line' || n.type === 'choice') expect(n.text?.raw ?? '', p).not.toMatch(/ハルト|ユイ/)
    }
  }, 60000)

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day98-grandma-morning')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day98.yaml: no-walk 実家 朝, first slot', () => {
    const day = parseDayYaml(readFileSync('content/days/day98.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day98-grandma-morning', location: 'away', away: 'jikka', time: '朝' })
  })
})
