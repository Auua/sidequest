// Scripted playthrough of the real day236-haruto-plan quest (content/quests/day236/haruto-plan.yaml) with QuestRunner.
// Day 236, 夜 at home (Fri 23 July; f-m only; phone): ハルト on LINE the night before the 花火大会: what to bring (the
// sheet, water: 要る; a rubbish bag); he goes to look at Monday's spot on the 土手 at noon and comes back (見てくる,
// 帰ってくる); 六時半 at 東口. Asking him to hold the spot alone all afternoon is the slip. partner +1.
// Repeats g-hitsuyou-iru and g-te-kimasu (their all-profile home is day236-notice).
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day236/haruto-plan.yaml', 'utf8')
let fm: CompiledQuest
const fresh = (): StoryState => ({
  day: 236,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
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
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (a: 0 | 1, check: 0 | 1 | 'slip') => {
  const r = new QuestRunner(fm, fresh())
  walk(r, ['open', 'h_tomorrow'])
  r.choose(a)
  walk(r, ['h_water', 'h_more'])
  r.choose(a)
  walk(r, ['h_ok', 'h_check'])
  expect(nodeOf(r)).toBe('c_check')
  if (check === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_check_again')
    r.choose(a)
  } else r.choose(check)
  walk(r, ['h_back', 'h_geta'])
  expect(nodeOf(r)).toBe('c_bye')
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day236-haruto-plan playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, check %s: repeats taught, partner +1, no flags', (a, check) => {
    const r = play(a, check)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    expect(r.state.taughtToday).toContain('grammar:g-hitsuyou-iru')
    expect(r.state.taughtToday).toContain('grammar:g-te-kimasu')
  })

  it('the repeats and the facts: water 要る, 見てくる／帰ってくる, 六時半 at 東口, Monday spot by the 桜 near the 橋', () => {
    expect(textOf(fm, 'h_water')).toContain('水は絶対要る')
    expect(textOf(fm, 'h_more')).toContain('何か要る物')
    expect(textOf(fm, 'h_check')).toContain('土手を見てくる')
    expect(textOf(fm, 'h_check')).toContain('橋の近くの大きい桜')
    expect(textOf(fm, 'h_back')).toContain('帰ってくる')
    expect(textOf(fm, 'h_back')).toContain('六時半に東口')
  })

  it('slip: holding the spot all afternoon gets a note, then two plain answers', () => {
    const opts = choiceOf(fm, 'c_check').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_check_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('f-m only, phone, unreviewed or ai-checked, authoring minimums; day236.yaml slot', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const n = Object.keys(fm.nodes).length
    expect(n).toBeGreaterThanOrEqual(12)
    expect(n).toBeLessThanOrEqual(30)
    const day = parseDayYaml(readFileSync('content/days/day236.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day236-haruto-plan', location: 'home', time: '夜' })
  })
})
