// Scripted playthrough of the real day139-bike-ride quest (content/quests/day139/bike-ride.yaml).
// Day 139, 夕方 at 中央公園 and the river path (Sat 17 Apr, f-m only): ハルト rents a シェアサイクル, 葉桜 along the
// river, riding side by side is the slip, the bridge at sunset, his light nerves about meeting her parents (partner +1),
// no race (安全運転). No target; g-ta-hou-ga-ii on the slip path. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day139/bike-ride.yaml', 'utf8')
let q: CompiledQuest
const fresh = (): StoryState => ({
  day: 139,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

describe('day139-bike-ride playthrough', () => {
  it.each([0, 1, 2])('side %i → the end; partner +1, no flags', (side) => {
    const r = new QuestRunner(q, fresh())
    walk(r, ['open', 'h_hi', 'rent', 'h_where'])
    r.choose(side % 2)
    walk(r, ['ride'])
    r.choose(side)
    if (side === 2) {
      expect(r.view().kind).toBe('feedback')
      r.advance()
      expect(nodeOf(r)).toBe('side_again')
      r.choose(0)
    }
    walk(r, ['one_line', 'bridge', 'h_gw'])
    r.choose(side % 2)
    walk(r, ['h_race', 'no_race', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    if (side === 2) expect(r.state.taughtToday).toContain('grammar:g-ta-hou-ga-ii')
  })

  it('slip: riding side by side gets a note, then only single file', () => {
    const opts = choiceOf('side').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('横に並んで')
    expect(choiceOf('side_again').options.map((o) => o.next)).toEqual(['one_line', 'one_line'])
  })

  it('canon: シェアサイクル 三十分で百五十円, 葉桜, his nerves about next month', () => {
    expect(lineOf('rent').text.raw).toContain('三十分で百五十円')
    expect(lineOf('ride').text.raw).toContain('葉桜')
    expect(lineOf('h_gw').text.raw).toContain('ご両親に会う')
    expect(lineOf('close').text.raw).toContain('四十分で、三百円')
  })

  it('f-m only, no grammar target, within the authoring limits', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
    for (const g of ['g-kurai-da', 'g-bakari-de', 'g-nazenara', 'g-tatte']) expect(SRC).not.toContain(g)
  })

  it('day139.yaml: the ride from the park in the evening, after the flea market', () => {
    const day = parseDayYaml(readFileSync('content/days/day139.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day139-bike-ride', location: 'station', away: 'park', time: '夕方' })
  })
})
