// Scripted playthrough of the real day124-spot quest (content/quests/day124/spot.yaml) with QuestRunner.
// Day 124, 夕方 at 中央公園 (Fri 2 Apr, all profiles): 鈴木さん and the player keep the spot from 三時; leaving the sheet
// alone is the slip; 鈴木さん's nerves (ことはない review); the others arrive at 六時半すぎ.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day124/spot.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 124,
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
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}

const play = (reassure: number, thirsty: number, pick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'buchou', 'park', 'suzuki_wow', 'spot', 'staff', 'suzuki_stay', 'sit', 'suzuki_nerves'])
  r.choose(reassure)
  walk(r, ['suzuki_calm'])
  r.choose(thirsty)
  if (thirsty === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['thirsty_slip'])
    expect(nodeOf(r)).toBe('thirsty_again')
    r.choose(pick)
  }
  walk(r, ['tea', 'nakamura_line', 'lights', 'suzuki_fast', 'arrive', 'nakamura', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day124-spot playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 1, 0],
    [0, 2, 0],
    [1, 2, 1],
  ])('reassure %i, thirsty %i, pick %i: reviews taught, no flags', (reassure, thirsty, pick) => {
    const r = play(reassure, thirsty, pick)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-koto-wa-nai', 'g-te-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: leaving the sheet alone gets a note, then only the two take-turns options', () => {
    const opts = choiceOf('thirsty').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('二人で行こう')
    expect(choiceOf('thirsty_again').options).toHaveLength(2)
  })

  it('canon facts', () => {
    expect(lineOf('open').text.raw).toContain('三時')
    expect(lineOf('open').text.raw).toContain('紙皿')
    expect(lineOf('park').text.raw).toContain('満開')
    expect(lineOf('staff').text.raw).toContain('残っていてください')
    expect(lineOf('suzuki_calm').text.raw).toContain('緊張することはない')
    expect(lineOf('nakamura_line').text.raw).toContain('六時半')
    expect(lineOf('arrive').text.raw).toContain('ゴミ袋')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day124-spot')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
