// Scripted playthrough of the real day144-yamaguchi quest (content/quests/day144/yamaguchi.yaml).
// Day 144, 夜 at home (Thu 22 Apr; f-f, m-f, m-m): 山口さん at the postboxes with the 市立図書館's 春の読書週間 flyer
// (22–28 Apr, 紙芝居 Sat/Sun from 十一時, a swap corner, 十五冊 instead of 十冊); her book tip; asking her to put a popular
// book aside is the slip; the library card (not tracked). Review only (g-made-madeni, g-kashira). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const choiceOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const lineOf = (q: CompiledQuest, id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'line') throw new Error(`${id} is not a line`)
  return n
}
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
const fresh = (): StoryState => ({
  day: 144,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

const SRC = readFileSync('content/quests/day144/yamaguchi.yaml', 'utf8')
let quest: CompiledQuest

beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-f')
}, 60000)

const toBorrow = (r: QuestRunner, pick: number) => {
  walk(r, ['open', 'y_hi'])
  r.choose(pick)
  walk(r, ['y_work', 'flyer', 'y_kami'])
  r.choose(pick)
  walk(r, ['y_ren', 'y_swap', 'y_book'])
}
const fromWhere = (r: QuestRunner, card: number) => {
  walk(r, ['y_where'])
  r.choose(card)
  walk(r, [card === 0 ? 'y_card_no' : 'y_card_yes', 'y_bye', 'close'])
  expect(r.view().kind).toBe('end')
  expect(r.state.flags).toEqual({})
  for (const g of ['g-made-madeni', 'g-kashira']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  for (const g of ['g-te-naide', 'g-kikan-ni-kaisuu', 'g-ba', 'g-tewa-ikenai', 'g-nakanaka-zehi', 'g-tara-ta']) expect(r.state.taughtToday).not.toContain(`grammar:${g}`)
}

describe('day144-yamaguchi playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
  ] as const)('pick %i, card %i → the end; no flags; review grammar only', (pick, card) => {
    const r = new QuestRunner(quest, fresh())
    toBorrow(r, pick)
    r.choose(pick)
    fromWhere(r, card)
  })

  it("slip: asking her to put the book aside gets a note and 山口さん's no, then only the two answers", () => {
    const opts = choiceOf(quest, 'borrow').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('取っておいてもらえませんか')
    const r = new QuestRunner(quest, fresh())
    toBorrow(r, 0)
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['y_slip'])
    expect(nodeOf(r)).toBe('borrow_again')
    expect(choiceOf(quest, 'borrow_again').options).toHaveLength(2)
    r.choose(1)
    fromWhere(r, 0)
  })

  it('the news facts in the flyer', () => {
    const t = lineOf(quest, 'flyer').text.raw
    for (const s of ['四月二十二日（木）〜二十八日（水）', '紙芝居', '午前十一時', '交換', '十五冊', '十冊']) expect(t).toContain(s)
  })

  it('other profiles only, and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual(['f-f', 'm-f', 'm-m'])
    for (const p of ['f-f', 'm-f', 'm-m'] as const) {
      const q = await compileFixture(SRC, p)
      for (const n of Object.values(q.nodes)) if (n.type === 'line') expect(n.text.raw, p).not.toMatch(/ハルト|ユイ/)
    }
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)

  it('day144.yaml: review, haruto-line, yamaguchi in order', () => {
    const day = parseDayYaml(readFileSync('content/days/day144.yaml', 'utf8'))
    expect(day.slots.map((s) => ('quest' in s ? s.quest : 'review'))).toEqual(['day144-fujii-review', 'day144-haruto-line', 'day144-yamaguchi', 'review'])
    expect(day.slots[2]).toEqual({ quest: 'day144-yamaguchi', location: 'home', time: '夜' })
  })
})
