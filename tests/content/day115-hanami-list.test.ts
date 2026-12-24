// Scripted playthrough of the real day115-hanami-list quest (content/quests/day115/hanami-list.yaml) with QuestRunner.
// Day 115, 昼 at the office (Wed 24 Mar, all profiles): 中村さん's shopping list for the 2 Apr 花見, 部長's 差し入れ, the
// slip (the dearest beer); でしょ／だろ; てもかまわない, ながら review.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day115/hanami-list.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 115,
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

const play = (small: number, thanks: number) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'nakamura_help', 'list', 'nakamura_count', 'nakamura_suzuki', 'suzuki_drink', 'nakamura_small'])
  r.choose(small)
  walk(r, ['nakamura_small_ok', 'buchou', 'nakamura_yes', 'buchou_family', 'nakamura_kids', 'buchou_drinks'])
  r.choose(thanks)
  walk(r, ['buchou_ok', 'nakamura_happy', 'suzuki_tanaka', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day115-hanami-list playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
  ])('small %i, thanks %i: the targets taught; no flags', (small, thanks) => {
    const r = play(small, thanks)
    expect(r.state.flags).toEqual({})
    for (const g of ['g-desho-daro', 'g-temo-kamawanai', 'g-nagara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('slip: the dearest beer gets a note and 部長, then only the two thank-yous', () => {
    expect(choiceOf('thanks').options.filter((o) => o.etiquette).length).toBe(1)
    expect(choiceOf('small').options.filter((o) => o.etiquette).length).toBe(0)
    const r = start('thanks')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['thanks_slip'])
    const again = choiceOf('thanks_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('高い'))).toBe(false)
    for (const i of [0, 1]) {
      const s = start('thanks_again')
      s.choose(i)
      expect(nodeOf(s)).toBe('buchou_ok')
    }
  })

  it('canon facts and target lines', () => {
    expect(lineOf('list').text.raw).toContain('四月二日')
    expect(lineOf('list').text.raw).toContain('一人二千円（高橋さんはなし）')
    expect(lineOf('nakamura_count').text.raw).toContain('十人')
    expect(lineOf('nakamura_suzuki').text.raw).toContain('飲めないでしょ？')
    expect(lineOf('buchou').text.raw).toContain('歓迎会でもあるんだろ？')
    expect(lineOf('buchou_family').text.raw).toContain('連れてきてもかまわない')
    expect(lineOf('buchou_drinks').text.raw).toContain('差し入れ')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day115-hanami-list')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
