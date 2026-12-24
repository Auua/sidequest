// Scripted playthrough of the real day111-dinner quest (content/quests/day111/dinner.yaml) with QuestRunner.
// Day 111, 夜 at the old そば屋 in 月見町 (Sat 20 Mar; f-m only): ざるそば with ハルト, pouring the つゆ over is the
// slip, そば湯, the 店の人's でしょう (review only, no new target), the お守り (reads omamori_sakura), their 花見.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day111/dinner.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 111,
  completedToday: [],
  taughtToday: [],
  flags,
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
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const choiceOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}

const play = (flags: StoryState['flags'], tsuyu: number, yotaNode: string, pick: number) => {
  const r = new QuestRunner(quest, fresh(flags))
  walk(r, ['open', 'seat', 'menu', 'h_menu'])
  r.choose(pick)
  walk(r, ['served'])
  r.choose(tsuyu)
  if (tsuyu === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['tsuyu_slip'])
    expect(nodeOf(r)).toBe('tsuyu_again')
    r.choose(0)
  }
  walk(r, ['slurp', 'h_taste', 'sobayu', 'crowd', yotaNode, 'h_hanami'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day111-dinner playthrough', () => {
  it.each([
    [{ omamori_sakura: true }, 0, 'h_yota_both', 0],
    [{ omamori_sakura: false }, 2, 'h_yota', 1],
    [{}, 1, 'h_yota', 0],
  ])('flags %j, tsuyu %i → %s; partner +1, でしょう taught, no new target', (flags, tsuyu, yotaNode, pick) => {
    const r = play(flags, tsuyu, yotaNode, pick)
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.flags).toEqual(flags)
    expect(r.state.taughtToday).toContain('grammar:g-deshou')
    expect(r.state.taughtToday.filter((t) => t.startsWith('grammar:'))).toEqual(['grammar:g-deshou'])
  })

  it('slip: pouring the つゆ over gets a note, then only the two ways of dipping', () => {
    const opts = choiceOf('tsuyu').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('全部かける')
    expect(choiceOf('tsuyu_again').options).toHaveLength(2)
  })

  it('canon: the 店の人 says 混むでしょう; the 花見 is decided by the bloom', () => {
    const crowd = quest.nodes.crowd
    if (crowd?.type !== 'line') throw new Error('crowd is not a line')
    expect(crowd.text.raw).toContain('混むでしょう')
    const h = quest.nodes.h_hanami
    if (h?.type !== 'line') throw new Error('h_hanami is not a line')
    expect(h.text.raw).toContain('咲き具合を見て決めよう')
  })

  it('is f-m only and meets the authoring minimums', () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-m'])
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  })

  it('day111.yaml: the dinner is the third slot, away at the そば屋 at 夜, before the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day111.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day111-dinner', location: 'station', away: 'soba-ya', time: '夜' })
    expect(day.slots[3]).toEqual({ review: true, location: 'home', time: '夜' })
  })
})
