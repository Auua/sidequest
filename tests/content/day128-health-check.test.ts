// Scripted playthrough of the real day128-health-check quest (content/quests/day128/health-check.yaml).
// Day 128, 朝 at 駅前のクリニック (Tue 6 Apr, all profiles): typed fasting answer; 母's call (answering in the waiting
// room is the slip); the stations; 最中に／最中だ target; body map (the eyes); ないでください, ほうがいい review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day128/health-check.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 128,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  await compileFixture(SRC, 'm-f') // the male profile still compiles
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
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const minimums = (id: string) =>
  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe(id)
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

const play = (call: number, pick: number, blood: number, answer: string, spot: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'reception'])
  expect(nodeOf(r)).toBe('fast_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('パンを食べました')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['reception_ok', 'card', 'phone'])
  r.choose(call)
  let mama = call
  if (call === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['call_slip'])
    expect(nodeOf(r)).toBe('call_again')
    r.choose(pick)
    mama = pick
  }
  walk(r, [mama === 0 ? 'mama_msg' : 'mama_out', 'stations', 'bp_nurse', 'sneeze', 'bp_again', 'blood_nurse'])
  r.choose(blood)
  walk(r, [...(blood === 1 ? ['blood_lie'] : []), 'blood_done', 'ecg', 'xray', 'doctor'])
  expect(nodeOf(r)).toBe('point_eye')
  expect(r.submitPoint('knee-r')).toEqual({ correct: false })
  expect(r.submitPoint(spot)).toEqual({ correct: true })
  walk(r, ['doctor_hay', 'finish', 'onigiri', 'suzuki_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day128-health-check playthrough', () => {
  it.each([
    [0, 0, 0, '何も食べていません', 'eye-r'],
    [1, 0, 1, '水だけです', 'eye-l'],
    [2, 0, 0, 'いいえ', 'nose'],
    [2, 1, 1, '水しか飲んでいません', 'eye-r'],
  ] as const)('call %i, pick %i, blood %i: targets taught, no flags', (call, pick, blood, answer, spot) => {
    const r = play(call, pick, blood, answer, spot)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    for (const g of ['g-saichuu', 'g-naide-kudasai', 'g-ta-hou-ga-ii']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: answering in the waiting room gets a note, then only the two other ways', () => {
    const opts = choiceOf(quest, 'call').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ここで出る')
    expect(choiceOf(quest, 'call_again').options).toHaveLength(2)
  })

  it('canon facts and target lines', () => {
    expect(lineOf('card').text.raw).toContain('心電図')
    expect(lineOf('bp_nurse').text.raw).toContain('測っている最中は、話さないでください')
    expect(lineOf('sneeze').text.raw).toContain('測っている最中に、くしゃみが出た')
    expect(lineOf('blood_nurse').text.raw).toContain('採血の最中に、気分が悪くなる方もいる')
    expect(lineOf('ecg').text.raw).toContain('心電図の最中は、動かないでください')
    expect(lineOf('doctor_hay').text.raw).toContain('目薬をもらったほうがいい')
    expect(lineOf('mama_msg').text.raw).toContain('中学の入学式')
    expect(lineOf('mama_out').text.raw).toContain('中学の入学式')
  })

  minimums('day128-health-check')
})
