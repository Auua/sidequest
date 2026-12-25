// Scripted playthrough of the real day129-pharmacy quest (content/quests/day129/pharmacy.yaml) with QuestRunner.
// Day 129, 夕方 at the 薬局 (Wed 7 Apr, all profiles; review only): ヒノキ pollen; typed: her symptoms, no tablets left,
// the dose (一日二回、朝と夜); doubling the dose on Saturday is the slip.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day129/pharmacy.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 129,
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
const inputOf = (id: string) => {
  const n = quest.nodes[id]
  if (n?.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const start = (id: string) => new QuestRunner({ ...quest, start: id }, fresh())
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}

const play = (ask: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'worry'])
  expect(r.submit('花粉症の薬をください')).toEqual({ correct: true })
  walk(r, ['pharm_hinoki', 'techou'])
  expect(r.submit('もうありません')).toEqual({ correct: true })
  walk(r, ['pharm_same'])
  r.choose(ask)
  let alcohol = ask === 0
  if (ask === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['ask_slip'])
    r.choose(1)
    alcohol = false
  }
  walk(r, [alcohol ? 'n_alcohol' : 'n_sleepy'])
  expect(r.submit('一日二回、朝と夜です')).toEqual({ correct: true })
  walk(r, ['pharm_dose', 'pharm_tip', 'pay', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day129-pharmacy playthrough', () => {
  it('every path reaches the end; review grammar taught; no flags', () => {
    for (const a of [0, 1, 2]) {
      const r = play(a)
      expect(r.state.flags).toEqual({})
      expect(r.state.taughtToday).toContain('grammar:g-naide-kudasai')
    }
    expect(play(0).state.taughtToday).toContain('grammar:g-ta-hou-ga-ii')
    expect(play(2).state.taughtToday).toContain('grammar:g-wake-dewa-nai')
  })

  it('slip: doubling the dose gets a note, then only the two good questions', () => {
    expect(choiceOf(quest, 'ask').options.filter((o) => o.etiquette).length).toBe(1)
    const again = choiceOf(quest, 'ask_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('二錠'))).toBe(false)
    expect(again.map((o) => o.next)).toEqual(['n_alcohol', 'n_sleepy'])
  })

  it.each([
    ['pharm_hi', 'pharm_hinoki'],
    ['pills_q', 'pharm_same'],
    ['dose_q', 'pharm_dose'],
  ])('every accepted answer of %s goes to %s', (id, next) => {
    const n = inputOf(id)
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start(id)
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe(next)
      }
    }
  })

  it.each([
    ['pharm_hi', 'はい'],
    ['pharm_hi', '頭が痛いんです'],
    ['pharm_hi', '風邪薬をください'],
    ['pills_q', 'まだあります'],
    ['pills_q', 'はい'],
    ['dose_q', '一日三回です'],
    ['dose_q', '朝だけです'],
    ['dose_q', 'はい'],
  ])('%s rejects %s', (id, a) => {
    expect(start(id).submit(a)).toEqual({ correct: false })
  })

  it('canon facts', () => {
    expect(lineOf('open').text.raw).toContain('ヒノキの花粉')
    expect(lineOf('pharm_hinoki').text.raw).toContain('ヒノキにも反応することが多いと言われています')
    expect(lineOf('techou').text.raw).toContain('一回一錠　一日二回（朝・夜）')
    expect(lineOf('pay').text.raw).toContain('二千三百六十円')
    expect(lineOf('worry').text.raw).toContain('三月の終わり')
    expect(lineOf('worry').text.raw).toContain('健康診断')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day129-pharmacy')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
