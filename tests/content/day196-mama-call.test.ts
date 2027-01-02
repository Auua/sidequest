// Scripted playthrough of the real day196-mama-call quest (content/quests/day196/mama-call.yaml) with QuestRunner.
// Day 196, 夜 at home (Sun 13 June; all profiles): 母's call — 陽太くん's book arrived (he reads it with the dictionary
// 健太くん bought him, and reads the Japanese to さくらちゃん); 父の日 next Sunday (20 June): 父 is 暑がり, おばあちゃん
// 寒がり; three present ideas (not tracked, nothing bought). Asking for 父 to ask him outright is the slip. Targets
// g-te-yaru and g-gari on all-profile nodes with no variants. No flags, no relationships.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day196/mama-call.yaml', 'utf8')
const TARGETS = ['g-te-yaru', 'g-gari']
let fm: CompiledQuest
let ff: CompiledQuest
let mf: CompiledQuest
let mm: CompiledQuest
const fresh = (): StoryState => ({
  day: 196,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  fm = await compileFixture(SRC, 'f-m')
  ff = await compileFixture(SRC, 'f-f')
  mf = await compileFixture(SRC, 'm-f')
  mm = await compileFixture(SRC, 'm-m')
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
const teachIds = (q: CompiledQuest, id: string): string[] => {
  const n = q.nodes[id]
  return n && 'teachIds' in n ? n.teachIds : []
}
const textOf = (q: CompiledQuest, id: string): string => {
  const n = q.nodes[id]
  return n && 'text' in n && n.text ? n.text.raw : ''
}
const IDEA = ['mama_sensu', 'mama_hat', 'mama_jinbei'] as const

const play = (q: CompiledQuest, a: 0 | 1, ask: 0 | 2 | 'slip', idea: 0 | 1 | 2) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'mama_hi'])
  r.choose(a)
  walk(r, ['mama_yota', 'mama_dict'])
  r.choose(a)
  walk(r, ['mama_sakura', 'mama_day'])
  r.choose(a)
  walk(r, ['mama_fathers'])
  expect(nodeOf(r)).toBe('c_ask')
  if (ask === 'slip') {
    r.choose(1)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['slip_reply'])
    expect(nodeOf(r)).toBe('c_ask_again')
    r.choose(a)
  } else r.choose(ask)
  walk(r, ['mama_gari', 'mama_gari2'])
  r.choose(idea)
  walk(r, [IDEA[idea], 'mama_send'])
  r.choose(a)
  walk(r, ['mama_swap', 'chichi'])
  r.choose(a)
  walk(r, ['chichi_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day196-mama-call playthrough', () => {
  it.each([
    [0, 0, 0],
    [1, 2, 1],
    [0, 'slip', 2],
    [1, 'slip', 0],
  ] as const)('choices %s, ask %s, idea %s: targets taught, no flags or relationships', (a, ask, idea) => {
    for (const q of [fm, ff, mf, mm]) {
      const r = play(q, a, ask, idea)
      expect(r.state.flags).toEqual({})
      expect(r.state.relationships).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on nodes every profile sees, none of them with a variant', () => {
    const where: Record<string, string[]> = {
      'g-te-yaru': ['mama_dict', 'mama_sakura'],
      'g-gari': ['mama_gari', 'mama_gari2'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) {
        for (const q of [fm, ff, mf, mm]) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
        expect(textOf(fm, id)).not.toBe('')
        expect(textOf(fm, id)).toBe(textOf(mm, id))
      }
  })

  it('父 speaks polite', () => {
    expect(textOf(fm, 'chichi')).toMatch(/ください。$/)
    expect(textOf(fm, 'chichi_bye')).toContain('ございます')
  })

  it('slip: asking 父 outright gets a note, then only the two quiet ways on', () => {
    const opts = choiceOf(fm, 'c_ask').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[1]?.etiquette).toBeDefined()
    const again = choiceOf(fm, 'c_ask_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })
})
