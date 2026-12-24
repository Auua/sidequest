// Scripted playthrough of the real day90-haruto-walk quest (content/quests/day90/haruto-walk.yaml) with QuestRunner.
// Day 90, 夕方 in 中央公園 (Sat 27 Feb, f-m only): peach blossom after the storm; ように見える review; うちに (いるうちに,
// 若いうちに, 明るいうちに, 咲いているうちに); reads farewell_gift and tanaka_knows; breaking a branch is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day90/haruto-walk.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 90,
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
const start = (id: string, flags: StoryState['flags'] = {}) => new QuestRunner({ ...quest, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (flags: StoryState['flags'], told: string, why: string, photoPick: number) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['arrive', 'h_hello', 'peach', 'h_tired'])
  r.choose(0)
  walk(r, [told, 'h_gift', 'h_why', why, 'h_lonely', 'worry'])
  r.choose(1)
  walk(r, ['h_uchi', 'h_young'])
  r.choose(photoPick)
  walk(r, ['h_photo', 'sunset', 'h_light', 'h_peach'])
  r.choose(0)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day90-haruto-walk playthrough', () => {
  it('unset flags: the card holder and family reasons; partner +1; うちに and ように見える taught', () => {
    const r = play({}, 'told_meishi', 'why_family', 0)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-uchi-ni')
    expect(r.state.taughtToday).toContain('grammar:g-you-ni-mieru')
  })

  it('pen and tanaka_knows = yes: the pen and the secret', () => {
    const r = play({ farewell_gift: 'pen', tanaka_knows: 'yes' }, 'told_pen', 'why_secret', 1)
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(lineOf('why_secret').text.raw).toContain('内緒')
  })

  it('meishi and tanaka_knows = no: the card holder and family reasons', () => {
    play({ farewell_gift: 'meishi', tanaka_knows: 'no' }, 'told_meishi', 'why_family', 0)
  })

  it('both replies, both ways of talking and both last answers lead on', () => {
    for (const [id, next] of [['reply', 'told_meishi'], ['say', 'h_uchi'], ['last', 'close']] as const) {
      for (const i of [0, 1]) {
        const r = start(id)
        r.choose(i)
        expect(nodeOf(r)).toBe(next)
      }
    }
    for (const i of [0, 1]) {
      const r = start('last')
      r.choose(i)
      expect(r.state.relationships).toEqual({ partner: 1 })
    }
  })

  it('slip: breaking off a branch gets a note, then only the two photos', () => {
    expect(choiceOf('photo').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('photo')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('photo_again')
    const again = choiceOf('photo_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('折って'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('photo_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('h_photo')
    }
  })

  it('the target lines', () => {
    expect(lineOf('peach').text.raw).toContain('光っているように見える')
    expect(lineOf('h_tired').text.raw).toContain('疲れてるように見える')
    expect(lineOf('h_uchi').text.raw).toContain('田中さんがいるうちに')
    expect(lineOf('h_young').text.raw).toContain('若いうちに')
    expect(lineOf('h_light').text.raw).toContain('明るいうちに')
    expect(lineOf('h_peach').text.raw).toContain('桃が咲いているうちに')
  })

  it('f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day90.yaml: the park slot is third, 夕方, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day90.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day90-haruto-walk', location: 'station', away: 'park', time: '夕方' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
