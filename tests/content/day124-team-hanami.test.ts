// Scripted playthrough of the real day124-team-hanami quest (content/quests/day124/team-hanami.yaml) with QuestRunner.
// Day 124, 夜 at 中央公園 (Fri 2 Apr, all profiles): the team 花見 and 高橋さん's welcome; typed: the 会費 (二千円);
// pressing beer on 藤井さん is the slip; the 高橋さん quiz (八年); にとって review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day124/team-hanami.yaml', 'utf8')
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

const play = (drink: number, pick: number, quiz: number, answer: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'nakamura_kaihi', 'taka_pay', 'fujii_ask'])
  expect(nodeOf(r)).toBe('kaihi_q')
  expect(r.submit('はい')).toEqual({ correct: false })
  expect(r.submit('三千円です')).toEqual({ correct: false })
  expect(r.submit(answer)).toEqual({ correct: true })
  walk(r, ['fujii_pay', 'drinks', 'kanpai'])
  r.choose(drink)
  if (drink === 2) {
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['drink_slip'])
    expect(nodeOf(r)).toBe('drink_again')
    r.choose(pick)
  }
  walk(r, ['fujii_juice', 'taka_speech', 'applause', 'suzuki_taka'])
  r.choose(quiz)
  walk(r, [quiz === 1 ? 'quiz_right' : 'quiz_wrong', 'tanaka_photo', 'tanaka_reply', 'fujii_night', 'nine', 'cleanup', 'nakamura_end', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day124-team-hanami playthrough', () => {
  it.each([
    [0, 0, 1, '二千円です'],
    [1, 1, 0, '一人二千円です'],
    [2, 0, 2, '会費は二千円でした'],
    [2, 1, 1, '二千円'],
  ] as const)('drink %i, pick %i, quiz %i, typed %s: にとって taught, no flags', (drink, pick, quiz, answer) => {
    const r = play(drink, pick, quiz, answer)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({})
    expect(r.state.taughtToday).toContain('grammar:g-ni-totte')
  })

  it('slip: pressing beer gets a note, then only the two kind offers', () => {
    const opts = choiceOf('drink').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('ビール')
    expect(choiceOf('drink_again').options).toHaveLength(2)
  })

  it('canon facts', () => {
    expect(lineOf('open').text.raw).toContain('十人')
    expect(lineOf('nakamura_kaihi').text.raw).toContain('一人二千円')
    expect(lineOf('nakamura_kaihi').text.raw).toContain('高橋さんは')
    expect(lineOf('kanpai').text.raw).toContain('差し入れ')
    expect(lineOf('kanpai').text.raw).toContain('歓迎会も兼ねて')
    expect(lineOf('taka_speech').text.raw).toContain('僕にとって')
    expect(lineOf('quiz_wrong').text.raw).toContain('八年')
    expect(lineOf('fujii_night').text.raw).toContain('私にとって')
    expect(lineOf('nine').text.raw).toContain('十時まで')
    expect(lineOf('cleanup').text.raw).toContain('持ち帰る')
    expect(choiceOf('quiz').options[1]?.text.raw).toContain('八年')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day124-team-hanami')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
