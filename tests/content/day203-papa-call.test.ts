// Scripted playthrough of the real day203-papa-call quest (content/quests/day203/papa-call.yaml) with QuestRunner.
// Day 203, 昼 at home (Sun 20 June, 父の日; all profiles): 父's call; the present arrived Saturday morning; typed: it
// was posted on Thursday (十七日); 母 in the background (照れ屋); mentioning the price is the slip; 父 won't lose it,
// won't go out in the midday heat; おばあちゃん's 親孝行; the 中干し next week. Targets g-to-iu and g-tari-shinai on
// all-profile nodes with no variants. The present is never named (reconciled after the merge). No flags.
import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { QuestRunner } from '../../src/engine/runner'
import type { StoryState } from '../../src/engine/story'
import type { CompiledQuest } from '../../src/content/compiled'
import { parseDayYaml } from '../../src/content/schema'
import { compileFixture } from '../helpers/compile'

const SRC = readFileSync('content/quests/day203/papa-call.yaml', 'utf8')
const TARGETS = ['g-to-iu', 'g-tari-shinai']
const quests: CompiledQuest[] = []
const fresh = (): StoryState => ({
  day: 203,
  completedToday: [],
  taughtToday: [],
  flags: {},
  relationships: {},
  dayLog: [],
  dayStart: { flags: {}, relationships: {} },
})

beforeAll(async () => {
  for (const p of ['f-m', 'f-f', 'm-f', 'm-m'] as const) quests.push(await compileFixture(SRC, p))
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

const play = (q: CompiledQuest, a: 0 | 1, react: 0 | 1 | 'slip', typed: string) => {
  const r = new QuestRunner(q, fresh())
  walk(r, ['open', 'chichi_hi'])
  r.choose(a)
  expect(nodeOf(r)).toBe('chichi_when')
  for (const wrong of ['水曜日', '金曜日', '土曜日']) expect(r.submit(wrong)).toEqual({ correct: false })
  expect(r.submit(typed)).toEqual({ correct: true })
  walk(r, ['chichi_thu', 'chichi_used', 'n_mama', 'mama_tereya', 'chichi_quiet'])
  expect(nodeOf(r)).toBe('c_react')
  if (react === 'slip') {
    r.choose(2)
    expect(r.view().kind).toBe('feedback')
    r.advance()
    walk(r, ['chichi_slip'])
    expect(nodeOf(r)).toBe('c_react_again')
    r.choose(a)
  } else r.choose(react)
  walk(r, ['chichi_keep', 'mama_shimau', 'chichi_obaachan', 'chichi_heat'])
  r.choose(a)
  walk(r, ['chichi_nakaboshi'])
  r.choose(a)
  walk(r, ['chichi_bye', 'mama_bye', 'close'])
  expect(r.view().kind).toBe('end')
  return r
}

describe('day203-papa-call playthrough', () => {
  it.each([
    [0, 0, '木曜日'],
    [1, 1, '十七日に送った'],
    [0, 'slip', '木曜日の仕事の帰りに送った'],
    [1, 'slip', '17日'],
  ] as const)('choices %s, react %s, typed %s: both targets taught, no flags', (a, react, typed) => {
    for (const q of quests) {
      const r = play(q, a, react, typed)
      expect(r.state.flags).toEqual({})
      for (const g of TARGETS) expect(r.state.taughtToday).toContain(`grammar:${g}`)
    }
  })

  it('targets sit on all-profile nodes; the quest has no variants', () => {
    const where: Record<string, string[]> = {
      'g-to-iu': ['mama_tereya', 'chichi_obaachan', 'chichi_nakaboshi'],
      'g-tari-shinai': ['chichi_keep', 'mama_shimau', 'chichi_heat'],
    }
    for (const [g, ids] of Object.entries(where))
      for (const id of ids) for (const q of quests) expect(teachIds(q, id), `${id} ${g}`).toContain(`grammar:${g}`)
    expect(SRC.includes('variants:')).toBe(false)
  })

  it('names the present as day 197 chose it (the 麦わら帽子)', () => {
    const body = SRC.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n')
    expect(body.includes('麦わら帽子')).toBe(true)
    for (const w of ['扇子', '甚平']) expect(body.includes(w), w).toBe(false)
  })

  it('slip: mentioning the price gets a note, then only the two kind replies', () => {
    const q = quests[0]!
    const opts = choiceOf(q, 'c_react').options
    expect(opts.filter((o) => o.etiquette).length).toBe(1)
    expect(opts[2]?.etiquette).toBeDefined()
    const again = choiceOf(q, 'c_react_again').options
    expect(again).toHaveLength(2)
    for (const o of again) expect(o.etiquette).toBeUndefined()
  })

  it('day203.yaml: papa-call is the first slot, home 昼', () => {
    const day = parseDayYaml(readFileSync('content/days/day203.yaml', 'utf8'))
    expect(day.slots[0]).toEqual({ quest: 'day203-papa-call', location: 'home', time: '昼' })
    expect(day.slots.at(-1)).toMatchObject({ review: true })
  })
})
