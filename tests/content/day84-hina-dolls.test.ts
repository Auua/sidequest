// Scripted playthrough of the real day84-hina-dolls quest (content/quests/day84/hina-dolls.yaml) with QuestRunner.
// Day 84, 昼 at 駅前のデパート (Sun 21 Feb, all profiles): the ひな人形 display, とは on the boards, のようだ／のような
// review; picking up a display piece is the slip; flag hina_doll = bought | looked; ひなあられ for 蓮くん on every path.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day84/hina-dolls.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 84,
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
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (lookPick: number, buyPick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['arrive', 'display', 'board1', 'board2'])
  r.choose(lookPick)
  walk(r, ['staff_hello', 'faces', 'staff_mamori'])
  r.choose(0)
  walk(r, ['staff_small', 'small_show'])
  r.choose(buyPick)
  walk(r, [buyPick === 0 ? 'buy_yes' : 'buy_no', 'arare', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day84-hina-dolls playthrough', () => {
  it('buying the small pair: hina_doll = bought; とは and のようだ taught', () => {
    const r = play(0, 0)
    expect(r.state.flags).toEqual({ hina_doll: 'bought' })
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-to-wa')
    expect(r.state.taughtToday).toContain('grammar:g-no-you-da')
    expect(r.state.taughtToday).toContain('word:ひなあられ')
  })

  it('just looking: hina_doll = looked, the staff says the fair runs to 三月三日', () => {
    const r = play(1, 1)
    expect(r.state.flags).toEqual({ hina_doll: 'looked' })
    expect(lineOf('buy_no').text.raw).toContain('三月三日まで')
  })

  it('both fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['look', 0, 'staff_hello'],
      ['look', 1, 'staff_hello'],
      ['reply', 0, 'staff_small'],
      ['reply', 1, 'staff_small'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: picking up a display piece gets a note, then only the two other ways to look', () => {
    expect(choiceOf('look').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('look')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('look_again')
    const again = choiceOf('look_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('手に取って'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('look_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('staff_hello')
    }
  })

  it('the boards define with とは; the ひなあられ is for 蓮くん on every path', () => {
    expect(lineOf('board1').style).toBe('document')
    expect(lineOf('board1').text.raw).toContain('ひな祭りとは')
    expect(lineOf('board2').text.raw).toContain('内裏びなとは')
    expect(lineOf('board2').text.raw).toContain('三人官女とは')
    expect(lineOf('arare').text.raw).toContain('蓮くん')
    expect(lineOf('small_show').text.raw).toContain('五千五百円')
    expect(lineOf('close').text.raw).toContain('梅まつり')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day84-hina-dolls')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day84.yaml: the デパート slot comes first, 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day84.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day84-hina-dolls', location: 'station', away: 'depato', time: '昼' })
  })
})
