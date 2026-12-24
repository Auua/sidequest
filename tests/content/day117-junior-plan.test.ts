// Scripted playthrough of the real day117-junior-plan quest (content/quests/day117/junior-plan.yaml) with QuestRunner.
// Day 117, 夕方 at the office (Fri 26 Mar, all profiles): 鈴木さん's April (a cloud certification, the new hire); doubting
// him is the slip; the report reply from 小林さん; the exam-fee scheme; Vた／Nの上で (target).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day117/junior-plan.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 117,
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

const play = (react: number, pick: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'suzuki_ask', 'suzuki_goal'])
  r.choose(react)
  if (react === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['react_slip'])
    expect(nodeOf(r)).toBe('react_again')
    r.choose(pick)
  }
  walk(r, ['suzuki_cert', 'suzuki_why', 'nakamura', 'suzuki_new'])
  r.choose(pick)
  walk(r, ['suzuki_ok', 'buchou'])
  r.choose(pick)
  walk(r, ['buchou_ok', 'buchou_suzuki', 'suzuki_thanks'])
  r.choose(pick)
  walk(r, ['close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day117-junior-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [2, 0],
    [2, 1],
  ])('react %i, pick %i: 上で taught, no flags', (react, pick) => {
    const r = play(react, pick)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-ta-ue-de')
  })

  it('slip: doubting him gets a note, then only the two kind replies', () => {
    const opts = choiceOf('react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('大丈夫？')
    expect(choiceOf('react_again').options).toHaveLength(2)
  })

  it('canon facts and target lines', () => {
    expect(lineOf('open').text.raw).toContain('火曜日に小林さんに送って')
    expect(lineOf('suzuki_goal').text.raw).toContain('部長と相談の上で')
    expect(lineOf('suzuki_cert').text.raw).toContain('調べた上で')
    expect(lineOf('suzuki_cert').text.raw).toContain('六月')
    expect(lineOf('suzuki_ok').text.raw).toContain('聞いた上で')
    expect(lineOf('buchou_ok').text.raw).toContain('相談の上で')
    expect(lineOf('buchou_suzuki').text.raw).toContain('申請書を出した上で')
    expect(lineOf('buchou_suzuki').text.raw).toContain('受験料')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day117-junior-plan')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
