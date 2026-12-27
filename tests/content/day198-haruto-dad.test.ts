// Scripted playthrough of the real day198-haruto-dad quest (content/quests/day198/haruto-dad.yaml) with QuestRunner.
// Day 198, 夜 at home (Tue 15 June; f-m only): ハルト asks for ideas for his own father's 父の日 present; she tells him
// about her 麦わら帽子 and suggests something (not tracked); suggesting a gift card is the slip. They meet Sat 十二時 at
// いつもの改札 for the station shops. Repeats g-jidoushi-shieki and g-baai-ja-nai. Partner +1 or +2, no flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day198/haruto-dad.yaml', 'utf8')
let fm: CompiledQuest
const fresh = (): StoryState => ({
  day: 198,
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
const choiceOf = (id: string) => {
  const n = fm.nodes[id]
  if (n?.type !== 'choice') throw new Error(`${id} is not a choice`)
  return n
}
const textOf = (id: string): string => {
  const n = fm.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}

const play = (a: 0 | 1, idea: 0 | 1 | 'slip', ume: 0 | 1) => {
  const r = new QuestRunner(fm, fresh())
  walk(r, ['open', 'h_hi'])
  r.choose(a)
  walk(r, ['h_dad', 'h_why', 'h_ask'])
  r.choose(a)
  walk(r, ['h_react', 'h_ideas'])
  expect(nodeOf(r)).toBe('c_idea')
  if (idea === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_idea_again')
    r.choose(a)
  } else r.choose(idea)
  walk(r, ['h_idea_ok', 'h_shy', 'h_plan'])
  r.choose(a)
  walk(r, ['h_time', 'h_umeshu'])
  r.choose(ume)
  walk(r, ['h_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day198-haruto-dad playthrough', () => {
  it('is f-m only', () => {
    expect(SRC).toMatch(/^profiles: \[f-m\]$/m)
  })

  it.each([
    [0, 0, 0, 2],
    [1, 1, 1, 1],
    [0, 'slip', 0, 2],
    [1, 'slip', 1, 1],
  ] as const)('choices %s, idea %s, ume %s: partner +%s, no flags, repeats taught', (a, idea, ume, partner) => {
    const r = play(a, idea, ume)
    expect(r.state.flags).toEqual({})
    expect(r.state.relationships).toEqual({ partner })
    expect(r.state.taughtToday).toContain('grammar:g-jidoushi-shieki')
    expect(r.state.taughtToday).toContain('grammar:g-baai-ja-nai')
  })

  it('the plan: Saturday 十二時 at いつもの改札, the present taken home on Sunday', () => {
    expect(textOf('h_time')).toContain('十二時に、いつもの改札')
    expect(textOf('h_time')).toContain('日曜日に実家に持ってく')
    expect(textOf('h_plan')).toContain('商店街')
  })

  it('slip: a gift card gets a note, then only the two real ideas', () => {
    const opts = choiceOf('c_idea').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf('c_idea_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
