// Scripted playthrough of the real day119-wedding-prep quest (content/quests/day119/wedding-prep.yaml) with QuestRunner.
// Day 119, 昼 at home (Sun 28 Mar, all profiles): writing the ご祝儀袋 from day 107 (the manners page, つまり…ということだ,
// the 筆ペン's grey tip as the slip, practice, the 中袋, the new notes), 母's typed question (三万円って書いた), the ふくさ.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day119/wedding-prep.yaml', 'utf8')
let quest: CompiledQuest
const fresh = (): StoryState => ({
  day: 119,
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

const play = (pen: number, amount: string) => {
  const r = new QuestRunner(quest, fresh())
  walk(r, ['open', 'page_pen', 'san', 'wari'])
  r.choose(pen)
  walk(r, [...(pen === 1 ? ['pen_check'] : []), 'practice', 'write', 'page_bills', 'kao', 'bills', 'photo'])
  expect(r.submit(amount)).toEqual({ correct: true })
  walk(r, ['mama_ok', 'mama_fukusa', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day119-wedding-prep playthrough', () => {
  it('the black tip, 金参萬円って書いた; the targets taught; no flags', () => {
    const r = play(0, '金参萬円って書いた')
    expect(r.state.flags).toEqual({})
    for (const g of ['g-tsumari-to-iu-koto', 'g-to-kaite-aru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('checking the page first; 三万円, 3万円 and 30000円 forms', () => {
    play(1, '三万円って書いた')
    play(0, '3万円')
    play(0, '30000円って書いた')
    play(0, 'さんまんえんだよ')
  })

  it('slip: the grey tip gets a note, then only the two good ways', () => {
    expect(choiceOf('pen').options.filter((o) => o.etiquette).length).toBe(1)
    const r = start('pen')
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    expect(nodeOf(r)).toBe('pen_again')
    const again = choiceOf('pen_again').options
    expect(again).toHaveLength(2)
    expect(again.some((o) => o.text.raw.includes('灰色'))).toBe(false)
    for (const [i, next] of [[0, 'practice'], [1, 'pen_check']] as const) {
      const s = start('pen_again')
      s.choose(i)
      expect(nodeOf(s)).toBe(next)
    }
  })

  it('every accepted answer goes to its target', () => {
    const n = inputOf('mama_q')
    expect(n.branches ?? []).toHaveLength(0)
    for (const a of n.accept) {
      for (const typed of [a.raw, a.readingNorm]) {
        const r = start('mama_q')
        expect(r.submit(typed), typed).toEqual({ correct: true })
        expect(nodeOf(r), typed).toBe('mama_ok')
      }
    }
  })

  it.each(['はい', 'うん', '二万円って書いた', '五万円', '一万円', '三千円', '住所と名前', '裏に住所と名前を書いた', '金額'])('mama_q rejects %s', (a) => {
    expect(start('mama_q').submit(a)).toEqual({ correct: false })
  })

  it('canon facts and target lines', () => {
    expect(lineOf('open').text.raw).toContain('新札三枚')
    expect(lineOf('open').text.raw).toContain('筆ペン')
    expect(lineOf('page_pen').text.raw).toContain('金参萬円')
    expect(lineOf('page_pen').text.raw).toContain('という意味です')
    expect(lineOf('page_pen').text.raw).toContain('薄墨は、お悔やみ')
    expect(lineOf('san').text.raw).toContain('つまり、「金参萬円」は三万円ということだ')
    expect(lineOf('wari').text.raw).toContain('避けたほうがいいということだ')
    expect(lineOf('kao').text.raw).toContain('ってことだ')
    expect(lineOf('mama_ok').text.raw).toContain('ってことね')
    expect(lineOf('write').text.raw).toContain('「寿」の下に')
    expect(lineOf('close').text.raw).toContain('ふくさに包んで')
    expect(lineOf('close').text.raw).toContain('あと十三日')
  })

  it('compiles for every profile and meets the authoring minimums', async () => {
    expect(parseQuestYaml(SRC).profiles).toEqual([...ALL_PROFILES])
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day119-wedding-prep')
    const nodes = Object.values(quest.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
    for (const n of nodes) if (n.type === 'line' || n.type === 'choice' || n.type === 'input') expect(n.hints.ja.raw && n.hints.note.raw && n.hints.en).toBeTruthy()
  }, 60000)
})
