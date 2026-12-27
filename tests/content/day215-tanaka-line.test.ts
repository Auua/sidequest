// Scripted playthrough of the real day215-tanaka-line quest (content/quests/day215/tanaka-line.yaml). Day 215, 夜 at
// home (Fri 2 July; profiles f-f, m-f, m-m; phone): 田中先輩 in 横浜 heard of the go-live and that 藤井さん is now
// officially on the team; saying the player knew early is the slip (canon 205); お盆 seats go on sale at 十時 a
// month ahead. Repeats g-nara, g-ba and g-you-to-omotte-iru. tanaka +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day215/tanaka-line.yaml', 'utf8')
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 215,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})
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

beforeAll(async () => {
  for (const p of ['f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
}, 60000)

const play = (q: CompiledQuest, a: 0 | 1, fujii: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 't_hi'])
  r.choose(a)
  walk(r, ['t_fujii'])
  expect(nodeOf(r)).toBe('c_fujii')
  if (fujii === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['t_slip'])
    expect(nodeOf(r)).toBe('c_fujii_again')
    r.choose(a)
  } else r.choose(fujii)
  walk(r, ['t_nara', 't_ba'])
  r.choose(a)
  walk(r, ['t_obon'])
  r.choose(a)
  walk(r, ['t_shinkansen', 't_summer', 't_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day215-tanaka-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, fujii %s: tanaka +1, repeats taught, no flags', (a, fujii) => {
    for (const q of quests) {
      const r = play(q, a, fujii)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({ tanaka: 1 })
      for (const g of ['g-nara', 'g-ba', 'g-you-to-omotte-iru']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('slip: saying she knew early; then only the two replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_fujii').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('知っていた')
    const again = choiceOf(q, 'c_fujii_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('profiles without f-m, phone, no variants, unreviewed or ai-checked, authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-f', 'm-f', 'm-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    expect(SRC.includes('variants:')).toBe(false)
    const nodes = Object.values(quests[0]!.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day215.yaml: tanaka-line is the home 夜 slot after haruto-line, then the review', () => {
    const day = parseDayYaml(readFileSync('content/days/day215.yaml', 'utf8'))
    expect(day.slots[2]).toEqual({ quest: 'day215-tanaka-line', location: 'home', time: '夜' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
