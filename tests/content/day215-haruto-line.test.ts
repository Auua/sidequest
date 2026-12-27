// Scripted playthrough of the real day215-haruto-line quest (content/quests/day215/haruto-line.yaml). Day 215, 夜 at
// home (Fri 2 July; f-m only; phone): ハルト's mother says the garden 梅 are ready; 梅酒 on Sunday at 十一時 at his
// parents' in 若葉台; accepting as a duty is the slip; the player has 佐藤さん's jam at 三時 (leave at two). Repeats
// g-ba, g-you-to-omotte-iru and g-nara. partner +1. No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml, parseQuestYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day215/haruto-line.yaml', 'utf8')
let q: CompiledQuest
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
const choiceOf = (id: string) => {
  const n = q.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (id: string) => {
  const n = q.nodes[id]
  return n && 'text' in n ? (n.text?.raw ?? '') : ''
}

beforeAll(async () => {
  q = await compileFixture(SRC, 'f-m')
}, 60000)

const play = (a: 0 | 1, sunday: 0 | 1 | 'slip') => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_ume', 'h_sunday'])
  expect(nodeOf(r)).toBe('c_sunday')
  if (sunday === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['h_slip'])
    expect(nodeOf(r)).toBe('c_sunday_again')
    r.choose(a)
  } else r.choose(sunday)
  walk(r, ['h_glad', 'n_three'])
  r.choose(a)
  walk(r, ['h_ba', 'h_mother', 'h_nara', 'h_romance'])
  r.choose(a)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day215-haruto-line playthrough', () => {
  it.each([
    [0, 0],
    [1, 1],
    [0, 'slip'],
    [1, 'slip'],
  ] as const)('choices %s, sunday %s: partner +1, repeats taught, no flags', (a, sunday) => {
    const r = play(a, sunday)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner: 1 })
    for (const g of ['g-ba', 'g-you-to-omotte-iru', 'g-nara']) expect(r.state.taughtToday).toContain(`grammar:${g}`)
  })

  it('the plan: Sunday 十一時 at his parents, back for 佐藤さん at 三時', () => {
    expect(textOf('h_sunday')).toContain('十一時')
    expect(textOf('n_three')).toContain('三時')
    expect(textOf('h_ba')).toContain('二時に出れば、三時には間に合う')
    expect(textOf('close')).toMatch(/十一時　梅酒[\s\S]*三時　ジャム/)
  })

  it('slip: accepting as a duty; c_sunday_again offers two replies', () => {
    const opts = choiceOf('c_sunday').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.text.raw).toContain('行かなきゃ')
    expect(choiceOf('c_sunday_again').options).toHaveLength(2)
  })

  it('f-m only, phone, unreviewed or ai-checked, authoring minimums', () => {
    const src = parseQuestYaml(SRC)
    expect(src.profiles).toEqual(['f-m'])
    expect(src.presentation).toBe('phone')
    expect(['unreviewed', 'ai-checked']).toContain(src.review)
    const nodes = Object.values(q.nodes)
    expect(nodes.length).toBeGreaterThanOrEqual(12)
    expect(nodes.length).toBeLessThanOrEqual(30)
  })

  it('day215.yaml: haruto-line is the home 夜 slot after the retro', () => {
    const day = parseDayYaml(readFileSync('content/days/day215.yaml', 'utf8'))
    expect(day.slots[1]).toEqual({ quest: 'day215-haruto-line', location: 'home', time: '夜' })
  })
})
