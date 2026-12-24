// Scripted playthrough of day74-errands (content/quests/day74/errands.yaml): the supermarket before the long weekend; ずつ, くなる／になる.
// Reads and sets no flags.
const SRC = readFileSync('content/quests/day74/errands.yaml', 'utf8')
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { ALL_PROFILES, parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const fresh = (flags: StoryState['flags'] = {}): StoryState => ({
  day: 74,
  completedToday: [],
  taughtToday: [],
  flags,
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
let quest: CompiledQuest
let alone: CompiledQuest
beforeAll(async () => {
  quest = await compileFixture(SRC, 'f-m')
  alone = await compileFixture(SRC, 'f-f')
}, 60000)

const nodeOf = (r: QuestRunner): string | undefined => {
  const v = r.view()
  return 'nodeId' in v ? v.nodeId : v.kind
}
const node = (id: string, q: CompiledQuest = quest) => {
  const n = q.nodes[id]
  if (!n) throw new Error(`no node ${id}`)
  return n
}
const choiceOf = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const inputOf = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'input') throw new Error(`${id} is not an input`)
  return n
}
const lineText = (id: string, q: CompiledQuest = quest) => {
  const n = node(id, q)
  if (n.type !== 'line') throw new Error(`${id} is not a line`)
  return n.text.raw
}
const start = (id: string, q: CompiledQuest = quest, flags: StoryState['flags'] = {}) => new QuestRunner({ ...q, start: id }, fresh(flags))
const walk = (r: QuestRunner, ids: string[]) => {
  for (const id of ids) {
    expect(nodeOf(r)).toBe(id)
    r.advance()
  }
}
/** Every accepted answer (raw and reading) goes to next; every branch answer to its branch. */
const everyAnswer = (id: string, q: CompiledQuest) => {
  const n = inputOf(id, q)
  for (const a of n.accept) {
    for (const typed of [a.raw, a.readingNorm]) {
      const r = start(id, q)
      expect(r.submit(typed), typed).toEqual({ correct: true })
      expect(nodeOf(r), typed).toBe(n.next)
    }
  }
  for (const b of n.branches ?? []) for (const a of b.accept) {
    const r = start(id, q)
    expect(r.submit(a.raw), a.raw).toEqual({ correct: true })
    expect(nodeOf(r), a.raw).toBe(b.next)
  }
}
const slipOf = (id: string, q: CompiledQuest = quest) => {
  const c = choiceOf(id, q)
  expect(c.options.filter((o) => o.etiquette).length).toBe(1)
  return c.options.findIndex((o) => o.etiquette)
}
const dayIds = (day: number) => parseDayYaml(readFileSync(`content/days/day${day}.yaml`, 'utf8')).slots.map((s) => ('quest' in s ? s.quest : 'review'))

describe('day74-errands playthrough', () => {
  it('main path (f-m): one 試食 cup, one of each, the tofu, the chocolate ingredients', () => {
    const r = new QuestRunner(quest, fresh())
    walk(r, ['open', 'memo', 'tasting'])
    r.choose(0)
    expect(r.submit('おいしいです')).toEqual({ correct: true })
    walk(r, ['basket', 'deli'])
    expect(r.submit('コロッケとメンチカツをください')).toEqual({ correct: false })
    expect(r.submit('コロッケとメンチカツを一つずつください')).toEqual({ correct: true })
    walk(r, ['deli_pack'])
    expect(r.submit('豆腐はどこですか')).toEqual({ correct: true })
    walk(r, ['tofu_ans', 'shelf', 'till', 'close'])
    expect(r.view().kind).toBe('end')
    expect(r.state.flags).toEqual({})
    const taught = r.state.taughtToday
    expect(taught.filter((t) => t.startsWith('word:')).length).toBeGreaterThanOrEqual(15)
    expect(taught).toEqual(expect.arrayContaining(['word:試食', 'word:惣菜', 'word:材料', 'grammar:g-zutsu', 'grammar:g-naru']))
  })

  it('二つずつ branches to two_each; one item to only_one; both rejoin', () => {
    const r = start('deli_order')
    expect(r.submit('コロッケとメンチカツを二つずつください')).toEqual({ correct: true })
    walk(r, ['two_each'])
    expect(nodeOf(r)).toBe('tofu')
    const o = start('deli_order')
    expect(o.submit('メンチカツを一つください')).toEqual({ correct: true })
    walk(o, ['only_one'])
    expect(nodeOf(o)).toBe('deli_pack')
  })

  it('slip: a second 試食 cup, then only the two good options', () => {
    const slip = slipOf('take')
    expect(choiceOf('take').options[slip]?.text.raw).toContain('もう一つ')
    const r = start('take')
    r.choose(slip)
    expect(r.view()).toMatchObject({ kind: 'feedback' })
    r.advance()
    expect(nodeOf(r)).toBe('take_again')
    expect(choiceOf('take_again').options.map((o) => [o.next, o.etiquette])).toEqual([
      ['taste', undefined],
      ['taste', undefined],
    ])
  })

  it.each(['taste', 'deli_order', 'tofu'])('%s: every accepted answer', (id) => {
    everyAnswer(id, quest)
  })

  it('f-m buys the 本命 ingredients; other profiles do not; the grammar is in the lines', () => {
    expect(lineText('shelf')).toContain('板チョコ')
    expect(lineText('shelf', alone)).not.toContain('板チョコ')
    expect(lineText('memo', alone)).not.toContain('チョコ')
    expect(lineText('open')).toContain('少しずつ長くなってきた')
    expect(lineText('tasting')).toContain('寒くなる')
    expect(lineText('deli')).toContain('一つずつ')
    expect(lineText('close')).toContain('春になる')
  })

  it('compiles for every profile; super 夕方', async () => {
    for (const p of ALL_PROFILES) expect((await compileFixture(SRC, p)).id).toBe('day74-errands')
    expect(Object.keys(quest.nodes).length).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day74.yaml', 'utf8'))
    expect(day.slots.find((s) => 'quest' in s && s.quest === 'day74-errands')).toMatchObject({ location: 'super', time: '夕方' })
  })
})
