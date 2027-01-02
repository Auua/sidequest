// Scripted playthrough of the real day70-end quest (content/quests/day70/end.yaml) with QuestRunner.
// Day 70, 夜 at home (Sun 7 Feb, f-m only, LINE): Saturday 13 Feb is decided; ことになる review; asking for sushi is the
// slip; reads temiyage (unset → the gift is not named).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day70/end.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 70,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: { ...flags }, relationships: {} },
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

describe('day70-end playthrough', () => {
  for (const [flags, line] of [
    [{ temiyage: 'wagashi' }, 't_wagashi'],
    [{ temiyage: 'fruit' }, 't_fruit'],
    [{ temiyage: 'local' }, 't_local'],
    [{}, 't_none'],
  ] as const) {
    it(`main path with ${JSON.stringify(flags)} → ${line}, partner +1`, () => {
      const r = new QuestRunner(quest, fresh({ ...flags }))
      walk(r, ['home', 'h_msg', 'h_dad'])
      r.choose(0)
      walk(r, ['h_food'])
      r.choose(0)
      walk(r, ['h_food_ok', line, 'decided', 'h_night'])
      r.choose(0)
      walk(r, ['close'])
      expect(r.view().kind).toBe('end')
      expect(r.state.flags).toEqual(flags)
      expect(r.state.relationships).toEqual({ partner: 1 })
      expect(r.state.taughtToday).toContain('grammar:g-koto-ni-natte-iru')
    })
  }

  it('the other options of the fine choices lead on the same way', () => {
    for (const [id, i, next] of [
      ['reply', 1, 'h_food'],
      ['food', 1, 'h_food_ok'],
      ['night', 1, 'close'],
    ] as const) {
      const r = start(id)
      r.choose(i)
      expect(nodeOf(r)).toBe(next)
    }
  })

  it('slip: asking for sushi gets a note, then only the two thankful options', () => {
    expect(choiceOf('food').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('food')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('food_again')
    const again = choiceOf('food_again').options.map((o) => o.text.raw)
    expect(again).toHaveLength(2)
    expect(again.some((t) => t.includes('お寿司'))).toBe(false)
    r.choose(1)
    expect(nodeOf(r)).toBe('h_food_ok')
  })

  it('the gift lines name the gift only when temiyage is set; ことになった lines', () => {
    expect(lineOf('t_wagashi').text.raw).toContain('どら焼き')
    expect(lineOf('t_fruit').text.raw).toContain('ゼリー')
    expect(lineOf('t_local').text.raw).toContain('パン屋')
    expect(lineOf('t_none').text.raw).not.toMatch(/どら焼き|ゼリー|パン屋/)
    expect(lineOf('h_msg').text.raw).toContain('来てもらうことになった')
    expect(lineOf('decided').text.raw).toContain('会うことになった')
    expect(lineOf('decided').text.raw).toContain('十三日')
  })

  it('is f-m only, a phone scene, and meets the authoring minimums', () => {
    const parsed = parseQuestYaml(SRC)
    expect(parsed.profiles).toEqual(['f-m'])
    expect(parsed.presentation).toBe('phone')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day70.yaml: the LINE is the last quest slot, at home 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day70.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day70-end', location: 'home', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
